package tn.darcraft.erp.application.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Alertes par email à l'administrateur : destinataires (vide = adresse d'envoi) et types d'alerte. */
public record AlertesRequest(
        @Size(max = 500, message = "Liste de destinataires trop longue") String destinataires,
        @NotNull(message = "Données invalides") Boolean casse,
        @NotNull(message = "Données invalides") Boolean aCommander) {
}
