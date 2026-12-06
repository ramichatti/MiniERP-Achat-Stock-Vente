package tn.darcraft.erp.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

/** Mot de passe oublié, étape 2 : nom d'utilisateur ou email du compte et code à 6 chiffres reçu par email. */
public record VerificationCodeRequest(
        @NotBlank(message = "Le nom d'utilisateur ou l'email est obligatoire")
        @Size(max = 120, message = "Nom d'utilisateur ou email invalide")
        String identifiant,
        @NotBlank(message = "Code invalide ou expiré")
        @Pattern(regexp = "\\s*\\d{6}\\s*", message = "Le code contient 6 chiffres")
        String code) {
}
