package tn.darcraft.erp.utilisateur.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** Taux de commission (%) d'un utilisateur, fixé par l'administrateur (page Charges). */
public record CommissionRequest(
        @NotNull(message = "Le taux de commission est obligatoire")
        @DecimalMin(value = "0.0", message = "Le taux de commission doit être compris entre 0 et 100 %")
        @DecimalMax(value = "100.0", message = "Le taux de commission doit être compris entre 0 et 100 %")
        BigDecimal tauxCommission) {
}
