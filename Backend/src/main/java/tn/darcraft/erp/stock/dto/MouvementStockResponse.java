package tn.darcraft.erp.stock.dto;

import tn.darcraft.erp.produit.Sku;

import tn.darcraft.erp.stock.MouvementStock;
import tn.darcraft.erp.stock.TypeMouvement;

import java.time.LocalDateTime;

public record MouvementStockResponse(
        Long id,
        LocalDateTime dateMouvement,
        TypeMouvement type,
        String typeLibelle,
        int sens,
        Long produitId,
        String produitReference,
        String produitSku,
        String produitDesignation,
        int quantite,
        int stockAvant,
        int stockApres,
        String referenceDocument,
        String motif,
        String utilisateur,
        /* Auteur du mouvement : identifiant et version de sa photo de profil (avatar). */
        Long utilisateurId,
        Long utilisateurPhotoVersion) {

    public static MouvementStockResponse from(MouvementStock m) {
        return new MouvementStockResponse(m.getId(), m.getDateMouvement(), m.getType(), m.getType().getLibelle(),
                m.getType().getSens(), m.getProduit().getId(), m.getProduit().getReference(), Sku.de(m.getProduit()),
                m.getProduit().getDesignation(), m.getQuantite(), m.getStockAvant(), m.getStockApres(),
                m.getReferenceDocument(), m.getMotif(),
                m.getUtilisateur() != null ? m.getUtilisateur().getNomComplet() : "Système",
                m.getUtilisateur() != null ? m.getUtilisateur().getId() : null,
                m.getUtilisateur() != null ? m.getUtilisateur().getPhotoVersion() : null);
    }
}
