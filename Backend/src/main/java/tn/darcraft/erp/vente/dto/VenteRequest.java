package tn.darcraft.erp.vente.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.darcraft.erp.vente.ModePaiement;

import java.util.List;

/** Nouvelle vente : elle est validée dès l'enregistrement (déduction immédiate du stock). */
public record VenteRequest(
        @NotNull(message = "Le mode de paiement est obligatoire") ModePaiement modePaiement,
        @Size(max = 500) String notes,
        @NotEmpty(message = "La vente doit contenir au moins un article") @Valid List<LigneVenteRequest> lignes) {
}
