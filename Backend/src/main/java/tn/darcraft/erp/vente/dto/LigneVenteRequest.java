package tn.darcraft.erp.vente.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record LigneVenteRequest(
        @NotNull(message = "Le produit est obligatoire") Long produitId,
        @NotNull(message = "La quantité est obligatoire") @Min(value = 1, message = "La quantité doit être au moins 1")
        Integer quantite,
        /* Prix unitaire TTC saisi à la vente (à défaut : prix de vente de la fiche article). Pas de réduction. */
        @DecimalMin(value = "0.0", message = "Le prix unitaire doit être positif") BigDecimal prixUnitaire) {
}
