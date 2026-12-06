package tn.darcraft.erp.utilisateur.dto;

import jakarta.validation.constraints.NotNull;

/** Affiche ou masque la commission et le montant dans la barre du haut de l'employé (Paramètres). */
public record AffichageCommissionRequest(
        @NotNull(message = "Données invalides") Boolean afficher) {
}
