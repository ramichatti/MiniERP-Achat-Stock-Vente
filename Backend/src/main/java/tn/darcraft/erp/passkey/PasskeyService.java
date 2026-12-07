package tn.darcraft.erp.passkey;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.DisabledException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.application.ApplicationService;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.config.SecurityProperties;
import tn.darcraft.erp.passkey.dto.PasskeyDtos.Appareil;
import tn.darcraft.erp.passkey.dto.PasskeyDtos.OptionsConnexion;
import tn.darcraft.erp.passkey.dto.PasskeyDtos.OptionsInscription;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.security.TokenService;
import tn.darcraft.erp.security.dto.LoginResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import com.webauthn4j.WebAuthnManager;
import com.webauthn4j.converter.AttestedCredentialDataConverter;
import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.credential.CredentialRecordImpl;
import com.webauthn4j.data.AuthenticationData;
import com.webauthn4j.data.AuthenticationParameters;
import com.webauthn4j.data.PublicKeyCredentialParameters;
import com.webauthn4j.data.PublicKeyCredentialType;
import com.webauthn4j.data.RegistrationData;
import com.webauthn4j.data.RegistrationParameters;
import com.webauthn4j.data.attestation.authenticator.AttestedCredentialData;
import com.webauthn4j.data.attestation.authenticator.AuthenticatorData;
import com.webauthn4j.data.attestation.statement.COSEAlgorithmIdentifier;
import com.webauthn4j.data.attestation.statement.NoneAttestationStatement;
import com.webauthn4j.data.client.Origin;
import com.webauthn4j.data.client.challenge.DefaultChallenge;
import com.webauthn4j.server.ServerProperty;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Connexion par Face ID / Windows Hello / empreinte (passkeys WebAuthn).
 * Chaque utilisateur enregistre ses appareils dans Mon profil ; la connexion vérifie la signature
 * de l'appareil avec la clé publique enregistrée, puis délivre le même jeton qu'une connexion classique.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class PasskeyService {

    /** Durée de validité d'un défi (navigator.credentials) : 2 minutes. */
    private static final long DUREE_DEFI_SECONDES = 120;
    private static final long TIMEOUT_MS = 60_000;
    private static final List<PublicKeyCredentialParameters> ALGORITHMES = List.of(
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.ES256),
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.RS256));

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final SecureRandom ALEA = new SecureRandom();

    private final ClePasskeyRepository repository;
    private final CurrentUserService currentUserService;
    private final TokenService tokenService;
    private final ApplicationService applicationService;
    private final SecurityProperties securityProperties;

    /** Domaine de l'application (localhost en développement) : les clés lui sont liées. */
    @Value("${darcraft.webauthn.rp-id:localhost}")
    private String rpId;

    private final WebAuthnManager webAuthn = WebAuthnManager.createNonStrictWebAuthnManager();
    private final AttestedCredentialDataConverter convertisseur = new AttestedCredentialDataConverter(new ObjectConverter());

    /** Défis en attente : inscription (clé « i:{utilisateur} ») et connexion (clé « c:{requête} »). */
    private final Map<String, Defi> defis = new ConcurrentHashMap<>();

    private record Defi(byte[] valeur, Instant expiration) {
    }

    // ------------------------------------------------------------------ Inscription (utilisateur connecté)

    public OptionsInscription optionsInscription() {
        Utilisateur u = currentUserService.get();
        byte[] defi = nouveauDefi("i:" + u.getId());
        List<Map<String, String>> exclues = repository.findByUtilisateurIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(c -> Map.of("type", "public-key", "id", c.getCredentialId()))
                .toList();
        return new OptionsInscription(
                B64.encodeToString(defi),
                Map.of("id", rpId, "name", applicationService.lire().nom()),
                Map.of("id", B64.encodeToString(String.valueOf(u.getId()).getBytes(StandardCharsets.UTF_8)),
                        "name", u.getUsername(), "displayName", u.getNomComplet()),
                List.of(Map.of("type", "public-key", "alg", -7), Map.of("type", "public-key", "alg", -257)),
                TIMEOUT_MS,
                "none",
                // Capteur de l'appareil (Face ID, Windows Hello) avec vérification de l'utilisateur
                Map.of("authenticatorAttachment", "platform", "residentKey", "required",
                        "requireResidentKey", true, "userVerification", "required"),
                exclues);
    }

    public Appareil inscrire(String nom, String reponseJson) {
        Utilisateur u = currentUserService.get();
        byte[] defi = prendreDefi("i:" + u.getId());
        RegistrationData donnees;
        try {
            donnees = webAuthn.verifyRegistrationResponseJSON(reponseJson,
                    new RegistrationParameters(serveur(defi), ALGORITHMES, true, true));
        } catch (RuntimeException e) {
            throw new BusinessException("Face ID n'a pas pu être enregistré sur cet appareil");
        }
        AuthenticatorData<?> auth = donnees.getAttestationObject().getAuthenticatorData();
        AttestedCredentialData cle = auth.getAttestedCredentialData();
        String id = B64.encodeToString(cle.getCredentialId());
        if (repository.findByCredentialId(id).isPresent()) {
            throw new BusinessException("Cet appareil est déjà enregistré");
        }
        ClePasskey c = new ClePasskey();
        c.setUtilisateur(u);
        c.setCredentialId(id);
        c.setDonnees(convertisseur.convert(cle));
        c.setCompteur(auth.getSignCount());
        c.setUvInitialise(auth.isFlagUV());
        c.setSauvegardable(auth.isFlagBE());
        c.setSauvegardee(auth.isFlagBS());
        c.setNom(nom.trim());
        return versAppareil(repository.save(c));
    }

    @Transactional(readOnly = true)
    public List<Appareil> mesAppareils() {
        return repository.findByUtilisateurIdOrderByCreatedAtDesc(currentUserService.get().getId()).stream()
                .map(PasskeyService::versAppareil)
                .toList();
    }

    public void supprimer(Long id) {
        ClePasskey c = repository.findByIdAndUtilisateurId(id, currentUserService.get().getId())
                .orElseThrow(() -> new NotFoundException("Appareil introuvable"));
        repository.delete(c);
    }

    // ------------------------------------------------------------------ Connexion (publique)

    public OptionsConnexion optionsConnexion() {
        String requete = UUID.randomUUID().toString();
        byte[] defi = nouveauDefi("c:" + requete);
        return new OptionsConnexion(requete, B64.encodeToString(defi), rpId, TIMEOUT_MS, "required");
    }

    public LoginResponse connecter(String requete, String reponseJson) {
        byte[] defi = prendreDefi("c:" + requete);
        AuthenticationData donnees;
        try {
            donnees = webAuthn.parseAuthenticationResponseJSON(reponseJson);
        } catch (RuntimeException e) {
            throw refus();
        }
        String id = B64.encodeToString(donnees.getCredentialId());
        ClePasskey c = repository.findByCredentialId(id).orElseThrow(PasskeyService::refus);
        CredentialRecordImpl enregistrement = new CredentialRecordImpl(new NoneAttestationStatement(), c.isUvInitialise(),
                c.isSauvegardable(), c.isSauvegardee(), c.getCompteur(), convertisseur.convert(c.getDonnees()),
                null, null, null, null);
        try {
            webAuthn.verify(donnees, new AuthenticationParameters(serveur(defi), enregistrement, null, true, true));
        } catch (RuntimeException e) {
            throw refus();
        }
        Utilisateur u = c.getUtilisateur();
        if (!u.isActif()) {
            throw new DisabledException("Compte désactivé");
        }
        c.setCompteur(donnees.getAuthenticatorData().getSignCount());
        c.setUvInitialise(c.isUvInitialise() || donnees.getAuthenticatorData().isFlagUV());
        c.setSauvegardee(donnees.getAuthenticatorData().isFlagBS());
        c.setDerniereUtilisation(LocalDateTime.now());
        u.setDerniereConnexion(LocalDateTime.now());
        TokenService.Jeton jeton = tokenService.generer(u);
        return new LoginResponse(jeton.valeur(), jeton.expiration(), UtilisateurResponse.from(u));
    }

    // ------------------------------------------------------------------ Outils

    private ServerProperty serveur(byte[] defi) {
        Set<Origin> origines = securityProperties.corsOrigins().stream().map(Origin::new).collect(Collectors.toSet());
        return new ServerProperty(origines, rpId, new DefaultChallenge(defi));
    }

    private byte[] nouveauDefi(String cle) {
        Instant maintenant = Instant.now();
        defis.values().removeIf(d -> d.expiration().isBefore(maintenant));
        byte[] valeur = new byte[32];
        ALEA.nextBytes(valeur);
        defis.put(cle, new Defi(valeur, maintenant.plusSeconds(DUREE_DEFI_SECONDES)));
        return valeur;
    }

    /** Un défi ne sert qu'une fois (retiré dès sa lecture). */
    private byte[] prendreDefi(String cle) {
        Defi d = defis.remove(cle);
        if (d == null || d.expiration().isBefore(Instant.now())) {
            throw new BusinessException("Délai dépassé : recommencez");
        }
        return d.valeur();
    }

    private static BusinessException refus() {
        return new BusinessException(HttpStatus.UNAUTHORIZED, "Face ID non reconnu : utilisez votre mot de passe ou enregistrez cet appareil dans Mon profil");
    }

    private static Appareil versAppareil(ClePasskey c) {
        return new Appareil(c.getId(), c.getNom(), c.getCreatedAt(), c.getDerniereUtilisation());
    }
}
