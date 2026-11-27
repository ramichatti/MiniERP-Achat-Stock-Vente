package tn.darcraft.erp.produit.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProduitRequest(
        /* Optionnelle : générée automatiquement (PRD-00001) si vide. */
        @Size(max = 30) String reference,
        @NotBlank(message = "La désignation est obligatoire") @Size(max = 150) String designation,
        @Size(max = 1000) String description,
        @NotNull(message = "La catégorie est obligatoire") Long categorieId,
        Long fournisseurId,
        @Size(max = 80) String origine,
        @Size(max = 80) String matiere,
        @Size(max = 20) String unite,
        @NotNull(message = "Le prix d'achat est obligatoire")
        @DecimalMin(value = "0.0", message = "Le prix d'achat doit être positif") BigDecimal prixAchatHT,
        @NotNull(message = "Le prix de vente est obligatoire")
        @DecimalMin(value = "0.0", message = "Le prix de vente doit être positif") BigDecimal prixVenteHT,
        @NotNull(message = "Le taux de TVA est obligatoire")
        @DecimalMin(value = "0.0") @DecimalMax(value = "100.0") BigDecimal tauxTva,
        @Min(value = 0, message = "Le stock minimum doit être positif") Integer stockMinimum,
        /* Uniquement à la création : génère un mouvement « Stock initial ». */
        @Min(value = 0, message = "Le stock initial doit être positif") Integer stockInitial,
        Boolean actif) {
}
