package tn.darcraft.erp.achat.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record CommandeAchatRequest(
        @NotNull(message = "Le fournisseur est obligatoire") Long fournisseurId,
        LocalDate dateCommande,
        LocalDate dateLivraisonPrevue,
        @Size(max = 500) String notes,
        @NotEmpty(message = "La commande doit contenir au moins une ligne") @Valid
        List<LigneCommandeAchatRequest> lignes) {
}
