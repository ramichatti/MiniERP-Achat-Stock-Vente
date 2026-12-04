package tn.darcraft.erp.vente.dto;

import tn.darcraft.erp.produit.Sku;

import tn.darcraft.erp.vente.LigneVente;

import java.math.BigDecimal;

/** Ligne de vente : prix unitaire et montant de ligne TTC. */
public record LigneVenteResponse(
        Long id,
        Long produitId,
        String reference,
        /* SKU de l'article (calculé, voir Sku). */
        String sku,
        String designation,
        int quantite,
        BigDecimal prixUnitaire,
        BigDecimal montantLigne,
        BigDecimal tauxTva,
        BigDecimal montantHT,
        BigDecimal montantTVA) {

    public static LigneVenteResponse from(LigneVente l) {
        return new LigneVenteResponse(l.getId(), l.getProduit().getId(), l.getReference(), Sku.de(l.getProduit()), l.getDesignation(),
                l.getQuantite(), l.getPrixUnitaire(), l.getMontantTTC(),
                l.getTauxTva(), l.getMontantHT(), l.getMontantTVA());
    }
}
