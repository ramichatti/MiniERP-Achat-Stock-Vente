package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.Sku;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

public record ProduitResponse(
        Long id,
        String reference,
        /* NOM-DESIGN-FOURNISSEUR abrégés (calculé, voir Sku). */
        String sku,
        /* Code-barres EAN-13. */
        String codeBarres,
        String designation,
        String description,
        Long categorieId,
        String categorieNom,
        Long sousCategorieId,
        String sousCategorieNom,
        Long fournisseurId,
        String fournisseurNom,
        String couleur,
        String design,
        BigDecimal prixAchatHT,
        BigDecimal prixVenteHT,
        BigDecimal tauxTva,
        BigDecimal prixVenteTTC,
        BigDecimal margeHT,
        BigDecimal tauxMarge,
        int quantiteStock,
        int seuilQuantite,
        BigDecimal valeurStock,
        String statutStock,
        boolean actif,
        LocalDateTime createdAt,
        /* Alertes de stock : date de la dernière écriture de stock (quand l'article est passé sous le seuil). */
        LocalDateTime dateAlerte) {

    public static ProduitResponse from(Produit p) {
        return from(p, null);
    }

    public static ProduitResponse from(Produit p, LocalDateTime dateAlerte) {
        BigDecimal marge = Montants.arrondir(p.getPrixVenteHT().subtract(p.getPrixAchatHT()));
        BigDecimal tauxMarge = p.getPrixAchatHT().signum() > 0
                ? marge.multiply(BigDecimal.valueOf(100)).divide(p.getPrixAchatHT(), 1, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        String statut = p.isEnRupture() ? "RUPTURE" : "DISPONIBLE";
        return new ProduitResponse(
                p.getId(), p.getReference(), Sku.de(p), p.getCodeBarres(), p.getDesignation(), p.getDescription(),
                p.getCategorie().getId(), p.getCategorie().getNom(),
                p.getSousCategorie() != null ? p.getSousCategorie().getId() : null,
                p.getSousCategorie() != null ? p.getSousCategorie().getNom() : null,
                p.getFournisseur() != null ? p.getFournisseur().getId() : null,
                p.getFournisseur() != null ? p.getFournisseur().getRaisonSociale() : null,
                p.getCouleur(), p.getDesign(),
                p.getPrixAchatHT(), p.getPrixVenteHT(), p.getTauxTva(), p.getPrixVenteTTC(),
                marge, tauxMarge,
                p.getQuantiteStock(), p.getSeuilQuantite(),
                Montants.arrondir(p.getPrixAchatHT().multiply(BigDecimal.valueOf(p.getQuantiteStock()))),
                statut, p.isActif(), p.getCreatedAt(), dateAlerte);
    }
}
