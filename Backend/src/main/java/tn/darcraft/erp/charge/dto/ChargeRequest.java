package tn.darcraft.erp.charge.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.darcraft.erp.charge.TypeCharge;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Charge saisie par l'administrateur : électricité, internet, eau ou autre. */
public record ChargeRequest(
        @NotNull(message = "Le type de charge est obligatoire") TypeCharge type,
        @Size(max = 120, message = "Le libellé ne peut pas dépasser 120 caractères") String libelle,
        @NotNull(message = "Le montant est obligatoire")
        @DecimalMin(value = "0.001", message = "Le montant doit être supérieur à 0") BigDecimal montant,
        @NotNull(message = "La date est obligatoire") LocalDate dateCharge) {
}
