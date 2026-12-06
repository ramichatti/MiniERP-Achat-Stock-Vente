package tn.darcraft.erp.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Mot de passe oublié : nom d'utilisateur ou adresse email du compte. */
public record MotDePasseOublieRequest(
        @NotBlank(message = "Le nom d'utilisateur ou l'email est obligatoire")
        @Size(max = 120, message = "Nom d'utilisateur ou email invalide")
        String identifiant) {
}
