package tn.darcraft.erp.passkey.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Échanges JSON de la connexion par Face ID (passkeys WebAuthn). Valeurs binaires en base64url. */
public final class PasskeyDtos {

    private PasskeyDtos() {
    }

    /** Options de navigator.credentials.create() (enregistrement d'un appareil). */
    public record OptionsInscription(
            String challenge,
            Map<String, String> rp,
            Map<String, String> user,
            List<Map<String, Object>> pubKeyCredParams,
            long timeout,
            String attestation,
            Map<String, Object> authenticatorSelection,
            List<Map<String, String>> excludeCredentials) {
    }

    /** Réponse du navigateur (RegistrationResponseJSON en texte) et nom de l'appareil. */
    public record Inscription(
            @NotBlank @Size(max = 80) String nom,
            @NotBlank @Size(max = 20000) String reponse) {
    }

    /** Options de navigator.credentials.get() (connexion) ; requete identifie le défi côté serveur. */
    public record OptionsConnexion(String requete, String challenge, String rpId, long timeout, String userVerification) {
    }

    public record Connexion(@NotBlank String requete, @NotBlank @Size(max = 20000) String reponse) {
    }

    /** Appareil enregistré, affiché dans Mon profil. */
    public record Appareil(Long id, String nom, LocalDateTime creeLe, LocalDateTime derniereUtilisation) {
    }
}
