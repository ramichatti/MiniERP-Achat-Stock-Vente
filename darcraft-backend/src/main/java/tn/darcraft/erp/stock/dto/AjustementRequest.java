package tn.darcraft.erp.stock.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Ajustement d'inventaire : on saisit la quantité réellement comptée en boutique. */
public record AjustementRequest(
        @NotNull(message = "Le produit est obligatoire") Long produitId,
        @NotNull(message = "La quantité constatée est obligatoire")
        @Min(value = 0, message = "La quantité constatée doit être positive") Integer quantiteConstatee,
        @NotBlank(message = "Le motif est obligatoire") @Size(max = 255) String motif) {
}
