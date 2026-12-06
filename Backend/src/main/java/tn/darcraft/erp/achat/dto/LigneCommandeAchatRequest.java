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
        /* Pas de réduction : montant de ligne = quantité x prix unitaire. */
        @DecimalMin(value = "0.0", message = "Le prix unitaire doit être positif") BigDecimal prixUnitaire,
        /* Prix de vente TTC saisi par l'administrateur (facultatif) : devient le prix de vente de l'article. */
        @DecimalMin(value = "0.0", message = "Le prix de vente doit être positif") BigDecimal prixVente) {
}
