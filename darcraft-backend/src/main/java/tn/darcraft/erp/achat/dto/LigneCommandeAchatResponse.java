package tn.darcraft.erp.achat.dto;

import tn.darcraft.erp.achat.LigneCommandeAchat;
import tn.darcraft.erp.produit.Sku;

import java.math.BigDecimal;

public record LigneCommandeAchatResponse(
        Long id,
        Long produitId,
        String produitReference,
        /* SKU de l'article (NOM-DESIGN-FOURNISSEUR abrégés). */
        String produitSku,
        String produitDesignation,
        String unite,
        int quantite,
        BigDecimal prixUnitaire,
        BigDecimal montantLigne,
        /* Prix de vente TTC saisi à l'achat (null si non saisi). */
        BigDecimal prixVente) {

    public static LigneCommandeAchatResponse from(LigneCommandeAchat l) {
        return new LigneCommandeAchatResponse(l.getId(), l.getProduit().getId(), l.getProduit().getReference(), Sku.de(l.getProduit()),
                l.getProduit().getDesignation(), l.getProduit().getUnite(), l.getQuantite(), l.getPrixUnitaire(),
                l.getMontantLigne(), l.getPrixVente());
    }
}
