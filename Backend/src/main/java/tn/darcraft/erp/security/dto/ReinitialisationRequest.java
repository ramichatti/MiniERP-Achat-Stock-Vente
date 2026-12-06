package tn.darcraft.erp.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Nouveau mot de passe, avec le nom d'utilisateur ou email du compte et le code à 6 chiffres reçu par email. */
public record ReinitialisationRequest(
        @NotBlank(message = "Le nom d'utilisateur ou l'email est obligatoire")
        @Size(max = 120, message = "Nom d'utilisateur ou email invalide")
        String identifiant,
        @NotBlank(message = "Code invalide ou expiré")
        @Pattern(regexp = "\\s*\\d{6}\\s*", message = "Le code contient 6 chiffres")
        String code,
        @NotBlank(message = "Le nouveau mot de passe est obligatoire")
        @Size(min = 6, max = 100, message = "Le mot de passe doit contenir au moins 6 caractères")
        String nouveauMotDePasse) {
}
