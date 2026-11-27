package tn.darcraft.erp.vente.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record LigneVenteRequest(
        @NotNull(message = "Le produit est obligatoire") Long produitId,
        @NotNull(message = "La quantité est obligatoire") @Min(value = 1, message = "La quantité doit être au moins 1")
        Integer quantite,
        /* Optionnel : prix de vente TTC du produit par défaut. */
        @DecimalMin(value = "0.0", message = "Le prix unitaire doit être positif") BigDecimal prixUnitaire,
        /* Réduction en dinars sur le total de la ligne (ex. 3 x 25 = 75 - réduction 5 = 70). */
        @DecimalMin(value = "0.0", message = "La réduction doit être positive") BigDecimal reduction) {
}
