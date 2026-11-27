package tn.darcraft.erp.produit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategorieRequest(
        @NotBlank(message = "Le nom de la catégorie est obligatoire") @Size(max = 80) String nom,
        @Size(max = 255) String description) {
}
