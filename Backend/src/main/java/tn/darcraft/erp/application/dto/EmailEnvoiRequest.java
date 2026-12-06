package tn.darcraft.erp.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Compte d'envoi des emails : adresse et mot de passe d'application (vide = garder l'actuel). */
public record EmailEnvoiRequest(
        @NotBlank(message = "L'adresse email est obligatoire")
        @Email(message = "Adresse email invalide")
        @Size(max = 120, message = "Adresse email invalide")
        String adresse,
        @Size(max = 100, message = "Mot de passe trop long")
        String motDePasse) {
}
