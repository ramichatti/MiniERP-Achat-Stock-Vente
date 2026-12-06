package tn.darcraft.erp.achat.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Nouvel achat : il est réceptionné dès l'enregistrement (entrée en stock immédiate). */
public record CommandeAchatRequest(
        @NotNull(message = "Le fournisseur est obligatoire") Long fournisseurId,
        LocalDate dateAchat,
        @Size(max = 500) String notes,
        @NotEmpty(message = "L'achat doit contenir au moins une ligne") @Valid
        List<LigneCommandeAchatRequest> lignes) {
}
