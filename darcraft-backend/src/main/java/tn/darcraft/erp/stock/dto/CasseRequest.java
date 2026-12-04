package tn.darcraft.erp.stock.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Article cassé en magasin : la quantité sort du stock (écriture « Sortie casse »). */
public record CasseRequest(
        @NotNull(message = "Le produit est obligatoire") Long produitId,
        @NotNull(message = "La quantité est obligatoire") @Min(value = 1, message = "La quantité doit être au moins 1")
        Integer quantite,
        @NotBlank(message = "Le motif de la casse est obligatoire")
        @Size(max = 200, message = "Le motif ne doit pas dépasser 200 caractères") String motif) {
}
