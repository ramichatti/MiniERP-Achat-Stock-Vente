package tn.darcraft.erp.charge.dto;

import tn.darcraft.erp.charge.Charge;
import tn.darcraft.erp.charge.TypeCharge;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ChargeResponse(
        Long id,
        TypeCharge type,
        String typeLibelle,
        String libelle,
        BigDecimal montant,
        LocalDate dateCharge,
        String creePar) {

    public static ChargeResponse from(Charge c) {
        return new ChargeResponse(c.getId(), c.getType(), c.getType().getLibelle(), c.getLibelle(), c.getMontant(),
                c.getDateCharge(), c.getCreePar() != null ? c.getCreePar().getNomComplet() : null);
    }
}
