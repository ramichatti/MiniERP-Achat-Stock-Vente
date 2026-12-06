package tn.darcraft.erp.security.dto;

import jakarta.validation.constraints.NotBlank;

/** Mot de passe de l'administrateur connecté, saisi à nouveau avant une action sensible. */
public record ConfirmationRequest(@NotBlank(message = "Le mot de passe est obligatoire") String motDePasse) {
}
