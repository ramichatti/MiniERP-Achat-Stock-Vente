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
        String creePar,
        /* Auteur : identifiant et version de sa photo de profil (avatar). */
        Long creeParId,
        Long creeParPhotoVersion) {

    public static ChargeResponse from(Charge c) {
        return new ChargeResponse(c.getId(), c.getType(), c.getType().getLibelle(), c.getLibelle(), c.getMontant(),
                c.getDateCharge(), c.getCreePar() != null ? c.getCreePar().getNomComplet() : null,
                c.getCreePar() != null ? c.getCreePar().getId() : null,
                c.getCreePar() != null ? c.getCreePar().getPhotoVersion() : null);
    }
}
