package tn.darcraft.erp.visage;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.security.ConfirmationService;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.security.dto.ConfirmationResponse;
import tn.darcraft.erp.security.TokenService;
import tn.darcraft.erp.security.dto.LoginResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Face ID par caméra : le navigateur calcule une signature du visage (128 nombres) ; le serveur garde
 * celles de l'enregistrement et reconnaît l'utilisateur à la connexion (distance euclidienne).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class VisageService {

    private static final int TAILLE = 128;
    private static final int MIN_PRISES = 3;
    private static final int MAX_PRISES = 20;
    /**
     * Distance maximale pour reconnaître un visage (plus bas = plus strict). Une webcam de PC donne
     * 0,3 à 0,6 entre deux images de la même personne ; 0,6 est la valeur conseillée par face-api.
     */
    private static final double SEUIL = 0.55;
    /** Écart minimal avec le deuxième visage le plus proche (évite de confondre deux personnes). */
    private static final double ECART = 0.04;
    /** Images envoyées à la connexion (moyennées pour réduire le bruit de la webcam). */
    private static final int MAX_IMAGES_CONNEXION = 5;

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(VisageService.class);
    /** Tentatives de connexion par adresse IP et par minute. */
    private static final int TENTATIVES_PAR_MINUTE = 10;

    private final VisageUtilisateurRepository repository;
    private final CurrentUserService currentUserService;
    private final TokenService tokenService;
    private final ConfirmationService confirmationService;

    private final Map<String, Deque<Instant>> tentatives = new ConcurrentHashMap<>();

    public record Etat(boolean configure, int prises, LocalDateTime date) {
    }

    @Transactional(readOnly = true)
    public Etat etat() {
        return repository.findByUtilisateurId(currentUserService.get().getId())
                .map(v -> new Etat(true, v.getNombre(), v.getUpdatedAt() != null ? v.getUpdatedAt() : v.getCreatedAt()))
                .orElse(new Etat(false, 0, null));
    }

    public Etat enregistrer(List<List<Double>> prises) {
        if (prises == null || prises.size() < MIN_PRISES || prises.size() > MAX_PRISES) {
            throw new BusinessException("Enregistrement du visage incomplet : recommencez");
        }
        prises.forEach(VisageService::verifier);
        Utilisateur u = currentUserService.get();
        VisageUtilisateur v = repository.findByUtilisateurId(u.getId()).orElseGet(VisageUtilisateur::new);
        v.setUtilisateur(u);
        v.setSignatures(prises.stream().map(VisageService::versTexte).collect(Collectors.joining(";")));
        v.setNombre(prises.size());
        repository.saveAndFlush(v);
        return etat();
    }

    @Transactional(readOnly = true)
    public List<Long> utilisateursVerifies() {
        return repository.idsUtilisateurs();
    }

    public void supprimer() {
        repository.findByUtilisateurId(currentUserService.get().getId()).ifPresent(repository::delete);
    }

    /**
     * Reconnaît l'utilisateur parmi les visages enregistrés des comptes actifs.
     * Pour chaque compte : moyenne, sur les images reçues, de la distance à la prise enregistrée la plus proche.
     */
    public LoginResponse connecter(List<List<Double>> images, String adresse) {
        limiter(adresse);
        if (images == null || images.isEmpty() || images.size() > MAX_IMAGES_CONNEXION) {
            throw new BusinessException("Signature du visage invalide");
        }
        images.forEach(VisageService::verifier);
        List<double[]> recues = images.stream().map(i -> i.stream().mapToDouble(Double::doubleValue).toArray()).toList();
        VisageUtilisateur meilleur = null;
        double d1 = Double.MAX_VALUE;
        double d2 = Double.MAX_VALUE;
        for (VisageUtilisateur v : repository.findAllByUtilisateurActifTrue()) {
            List<double[]> prises = Arrays.stream(v.getSignatures().split(";")).map(VisageService::depuisTexte).toList();
            double d = recues.stream()
                    .mapToDouble(s -> prises.stream().mapToDouble(p -> distance(s, p)).min().orElse(Double.MAX_VALUE))
                    .average().orElse(Double.MAX_VALUE);
            if (d < d1) {
                d2 = d1;
                d1 = d;
                meilleur = v;
            } else if (d < d2) {
                d2 = d;
            }
        }
        log.info("Face ID : visage le plus proche {} à {} (suivant à {})",
                meilleur == null ? "-" : meilleur.getUtilisateur().getUsername(),
                d1 == Double.MAX_VALUE ? "-" : String.format(Locale.ROOT, "%.3f", d1),
                d2 == Double.MAX_VALUE ? "-" : String.format(Locale.ROOT, "%.3f", d2));
        if (meilleur == null || d1 > SEUIL || d2 - d1 < ECART) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Visage non reconnu : réessayez ou utilisez votre mot de passe");
        }
        Utilisateur u = meilleur.getUtilisateur();
        u.setDerniereConnexion(LocalDateTime.now());
        TokenService.Jeton jeton = tokenService.generer(u);
        return new LoginResponse(jeton.valeur(), jeton.expiration(), UtilisateurResponse.from(u));
    }

    /**
     * Confirmation d'identité de l'administrateur connecté par son visage (au lieu du mot de passe) :
     * comparaison avec SON visage enregistré uniquement, puis même jeton de confirmation que le mot de passe.
     */
    public ConfirmationResponse confirmerIdentite(List<List<Double>> images) {
        Utilisateur moi = currentUserService.get();
        limiter("confirmation:" + moi.getUsername().toLowerCase(Locale.ROOT));
        if (images == null || images.isEmpty() || images.size() > MAX_IMAGES_CONNEXION) {
            throw new BusinessException("Signature du visage invalide");
        }
        images.forEach(VisageService::verifier);
        VisageUtilisateur v = repository.findByUtilisateurId(moi.getId())
                .orElseThrow(() -> new BusinessException("Face ID n'est pas configuré pour votre compte : utilisez votre mot de passe"));
        List<double[]> prises = Arrays.stream(v.getSignatures().split(";")).map(VisageService::depuisTexte).toList();
        double d = images.stream()
                .map(i -> i.stream().mapToDouble(Double::doubleValue).toArray())
                .mapToDouble(s -> prises.stream().mapToDouble(p -> distance(s, p)).min().orElse(Double.MAX_VALUE))
                .average().orElse(Double.MAX_VALUE);
        log.info("Face ID : confirmation de {} à {}", moi.getUsername(), String.format(Locale.ROOT, "%.3f", d));
        if (d > SEUIL) {
            // 400 et non 401 : un 401 fermerait la session de l'administrateur
            throw new BusinessException("Visage non reconnu : réessayez ou utilisez votre mot de passe");
        }
        return confirmationService.emettre(moi);
    }

    // ------------------------------------------------------------------ Outils

    private void limiter(String adresse) {
        Instant maintenant = Instant.now();
        // Oublie les adresses sans tentative depuis plus d'une minute (la table ne grossit pas indéfiniment)
        tentatives.values().removeIf(d -> {
            synchronized (d) {
                return d.isEmpty() || d.peekLast().isBefore(maintenant.minusSeconds(60));
            }
        });
        Deque<Instant> liste = tentatives.computeIfAbsent(adresse == null ? "?" : adresse, k -> new ArrayDeque<>());
        synchronized (liste) {
            while (!liste.isEmpty() && liste.peekFirst().isBefore(maintenant.minusSeconds(60))) {
                liste.pollFirst();
            }
            if (liste.size() >= TENTATIVES_PAR_MINUTE) {
                throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, "Trop de tentatives : patientez une minute");
            }
            liste.addLast(maintenant);
        }
    }

    private static void verifier(List<Double> signature) {
        if (signature == null || signature.size() != TAILLE
                || signature.stream().anyMatch(x -> x == null || !Double.isFinite(x) || Math.abs(x) > 1)) {
            throw new BusinessException("Signature du visage invalide");
        }
    }

    private static String versTexte(List<Double> signature) {
        return signature.stream().map(x -> String.format(Locale.ROOT, "%.6f", x)).collect(Collectors.joining(","));
    }

    private static double[] depuisTexte(String texte) {
        return Arrays.stream(texte.split(",")).mapToDouble(Double::parseDouble).toArray();
    }

    private static double distance(double[] a, double[] b) {
        double somme = 0;
        for (int i = 0; i < Math.min(a.length, b.length); i++) {
            double e = a[i] - b[i];
            somme += e * e;
        }
        return Math.sqrt(somme);
    }
}
