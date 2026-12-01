package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.produit.Produit;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

public record ProduitResponse(
        Long id,
        String reference,
        String designation,
        String description,
        Long categorieId,
        String categorieNom,
        Long fournisseurId,
        String fournisseurNom,
        String origine,
        String matiere,
        String couleur,
        String design,
        String unite,
        BigDecimal prixAchatHT,
        BigDecimal prixVenteHT,
        BigDecimal tauxTva,
        BigDecimal prixVenteTTC,
        BigDecimal margeHT,
        BigDecimal tauxMarge,
        int quantiteStock,
        BigDecimal valeurStock,
        String statutStock,
        boolean actif,
        LocalDateTime createdAt) {

    public static ProduitResponse from(Produit p) {
        BigDecimal marge = Montants.arrondir(p.getPrixVenteHT().subtract(p.getPrixAchatHT()));
        BigDecimal tauxMarge = p.getPrixAchatHT().signum() > 0
                ? marge.multiply(BigDecimal.valueOf(100)).divide(p.getPrixAchatHT(), 1, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        String statut = p.isEnRupture() ? "RUPTURE" : "DISPONIBLE";
        return new ProduitResponse(
                p.getId(), p.getReference(), p.getDesignation(), p.getDescription(),
                p.getCategorie().getId(), p.getCategorie().getNom(),
                p.getFournisseur() != null ? p.getFournisseur().getId() : null,
                p.getFournisseur() != null ? p.getFournisseur().getRaisonSociale() : null,
                p.getOrigine(), p.getMatiere(), p.getCouleur(), p.getDesign(), p.getUnite(),
                p.getPrixAchatHT(), p.getPrixVenteHT(), p.getTauxTva(), p.getPrixVenteTTC(),
                marge, tauxMarge,
                p.getQuantiteStock(),
                Montants.arrondir(p.getPrixAchatHT().multiply(BigDecimal.valueOf(p.getQuantiteStock()))),
                statut, p.isActif(), p.getCreatedAt());
    }
}
