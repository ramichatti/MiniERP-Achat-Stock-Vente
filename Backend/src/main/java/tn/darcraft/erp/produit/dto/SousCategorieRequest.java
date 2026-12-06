package tn.darcraft.erp.produit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SousCategorieRequest(
        @NotNull(message = "La catégorie est obligatoire") Long categorieId,
        @NotBlank(message = "Le nom de la sous-catégorie est obligatoire") @Size(max = 80) String nom,
        @Size(max = 255) String description) {
}
