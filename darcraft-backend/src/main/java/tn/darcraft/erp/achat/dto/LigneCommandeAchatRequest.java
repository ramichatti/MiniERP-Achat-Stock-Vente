package tn.darcraft.erp.achat.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record LigneCommandeAchatRequest(
        @NotNull(message = "Le produit est obligatoire") Long produitId,
        @NotNull(message = "La quantité est obligatoire") @Min(value = 1, message = "La quantité doit être au moins 1")
        Integer quantite,
        @NotNull(message = "Le prix unitaire est obligatoire")
        @DecimalMin(value = "0.0", message = "Le prix unitaire doit être positif") BigDecimal prixUnitaire,
        /* Réduction en dinars sur le total de la ligne (optionnelle). */
        @DecimalMin(value = "0.0", message = "La réduction doit être positive") BigDecimal reduction) {
}
