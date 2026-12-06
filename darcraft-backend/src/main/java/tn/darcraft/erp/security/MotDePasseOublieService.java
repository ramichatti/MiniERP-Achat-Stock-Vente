package tn.darcraft.erp.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import tn.darcraft.erp.application.ApplicationService;
import tn.darcraft.erp.application.EmailService;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.i18n.Messages;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;

/**
 * Mot de passe oublié, en trois temps :
 * 1. l'utilisateur saisit son nom d'utilisateur ou son email : un code à 6 chiffres lui est envoyé (valable quelques minutes) ;
 * 2. il saisit le code reçu ;
 * 3. il choisit un nouveau mot de passe (le code est vérifié à nouveau puis effacé).
 * La réponse de l'étape 1 est la même que le compte existe ou non (on ne révèle pas les comptes).
 * Seule l'empreinte SHA-256 du code est stockée ; après 5 codes faux, le code est annulé.
 */
@Slf4j
@Service
public class MotDePasseOublieService {

    private static final SecureRandom ALEATOIRE = new SecureRandom();
    private static final int ESSAIS_MAX = 5;
    private static final String CODE_INVALIDE = "Code invalide ou expiré";

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final ApplicationService applicationService;
    private final long dureeMinutes;

    public MotDePasseOublieService(UtilisateurRepository repository, PasswordEncoder passwordEncoder,
                                   EmailService emailService, ApplicationService applicationService,
                                   @Value("${darcraft.reinitialisation.duree-minutes:15}") long dureeMinutes) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.applicationService = applicationService;
        this.dureeMinutes = dureeMinutes;
    }

    /** Étape 1 : envoie un code si un compte actif correspond (nom d'utilisateur ou email) (un nouveau code remplace le précédent). */
    @Transactional
    public void demander(String identifiant) {
        Utilisateur u = repository.findByIdentifiant(identifiant).orElse(null);
        if (u == null || !u.isActif() || u.getEmail() == null || u.getEmail().isBlank()) {
            log.info("Mot de passe oublié : aucun compte actif pour {}", identifiant);
            return;
        }
        String code = String.format("%06d", ALEATOIRE.nextInt(1_000_000));
        u.setReinitialisationJeton(empreinte(u, code));
        u.setReinitialisationExpiration(LocalDateTime.now().plusMinutes(dureeMinutes));
        u.setReinitialisationEssais(0);

        if (!emailService.estConfigure()) {
            // Email d'envoi pas encore configuré : le code reste utilisable depuis le journal
            log.warn("Email d'envoi non configuré. Code de réinitialisation pour {} : {}", u.getUsername(), code);
            return;
        }
        emailService.envoyer(u.getEmail(), Messages.traduire("{0} : votre code de réinitialisation",
                applicationService.lire().nom()), html(u, code));
    }

    /** Étape 2 : vérifie le code (sans l'effacer). */
    @Transactional(noRollbackFor = BusinessException.class)
    public void verifier(String identifiant, String code) {
        valider(identifiant, code);
    }

    /** Étape 3 : nouveau mot de passe, si le code est encore valide. Le code ne sert qu'une fois. */
    @Transactional(noRollbackFor = BusinessException.class)
    public void reinitialiser(String identifiant, String code, String nouveauMotDePasse) {
        Utilisateur u = valider(identifiant, code);
        u.setPassword(passwordEncoder.encode(nouveauMotDePasse));
        u.setReinitialisationJeton(null);
        u.setReinitialisationExpiration(null);
        u.setReinitialisationEssais(0);
        log.info("Mot de passe réinitialisé par code email pour {}", u.getUsername());
    }

    /** Code juste et non expiré ; un code faux compte un essai (le code est annulé au 5e). */
    private Utilisateur valider(String identifiant, String code) {
        Utilisateur u = repository.findByIdentifiant(identifiant)
                .filter(x -> x.isActif() && x.getReinitialisationJeton() != null
                        && x.getReinitialisationExpiration() != null
                        && x.getReinitialisationExpiration().isAfter(LocalDateTime.now()))
                .orElseThrow(() -> new BusinessException(CODE_INVALIDE));
        if (!MessageDigest.isEqual(empreinte(u, code.trim()).getBytes(StandardCharsets.UTF_8),
                u.getReinitialisationJeton().getBytes(StandardCharsets.UTF_8))) {
            int essais = u.getReinitialisationEssais() + 1;
            u.setReinitialisationEssais(essais);
            if (essais >= ESSAIS_MAX) {
                u.setReinitialisationJeton(null);
                u.setReinitialisationExpiration(null);
                throw new BusinessException("Trop d'essais : demandez un nouveau code");
            }
            throw new BusinessException(CODE_INVALIDE);
        }
        return u;
    }

    private String html(Utilisateur u, String code) {
        var identite = applicationService.lire();
        String couleur = identite.couleur() != null && identite.couleur().matches("#[0-9a-fA-F]{6}")
                ? identite.couleur() : "#0f6cbd";
        return """
                <div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#242424;max-width:520px">
                  <h2 style="font-weight:600;margin:0 0 16px">%s</h2>
                  <p>%s</p>
                  <p>%s</p>
                  <p style="margin:24px 0;font-size:32px;font-weight:700;letter-spacing:8px;color:%s">%s</p>
                  <p style="color:#616161;font-size:12px">%s</p>
                </div>
                """.formatted(
                HtmlUtils.htmlEscape(identite.nom()),
                HtmlUtils.htmlEscape(Messages.traduire("Bonjour {0},", u.getPrenom())),
                HtmlUtils.htmlEscape(Messages.traduire(
                        "Voici le code pour réinitialiser le mot de passe de votre compte « {0} ». Il est valable {1} minutes.",
                        u.getUsername(), dureeMinutes)),
                couleur,
                code,
                HtmlUtils.htmlEscape(Messages.traduire(
                        "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre mot de passe ne change pas.")));
    }

    /** Empreinte liée au compte : le même code ne vaut que pour cet utilisateur. */
    private static String empreinte(Utilisateur u, String code) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256")
                    .digest((u.getId() + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
