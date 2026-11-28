package tn.darcraft.erp.achat.dto;

import tn.darcraft.erp.achat.LigneCommandeAchat;

import java.math.BigDecimal;

public record LigneCommandeAchatResponse(
        Long id,
        Long produitId,
        String produitReference,
        String produitDesignation,
        String unite,
        int quantite,
        BigDecimal prixUnitaire,
        BigDecimal reduction,
        BigDecimal montantLigne) {

    public static LigneCommandeAchatResponse from(LigneCommandeAchat l) {
        return new LigneCommandeAchatResponse(l.getId(), l.getProduit().getId(), l.getProduit().getReference(),
                l.getProduit().getDesignation(), l.getProduit().getUnite(), l.getQuantite(), l.getPrixUnitaire(),
                l.getReduction(), l.getMontantLigne());
    }
}
