package tn.darcraft.erp.dashboard.dto;

import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.vente.dto.VenteResponse;

import java.math.BigDecimal;
import java.util.List;

/** Indicateurs clés (cues du Role Center). */
public record DashboardResponse(
        BigDecimal chiffreAffairesJour,
        BigDecimal chiffreAffairesMois,
        BigDecimal chiffreAffairesMoisPrecedent,
        long ventesJour,
        long ventesMois,
        BigDecimal panierMoyen,
        BigDecimal achatsMois,
        long commandesBrouillon,
        long commandesEnAttente,
        BigDecimal valeurStock,
        long produitsActifs,
        long produitsEnAlerte,
        long produitsEnRupture,
        long fournisseursActifs,
        List<SerieDto> ventes30Jours,
        List<SerieDto> ventesParCategorie,
        List<TopProduitDto> topProduits,
        List<VenteResponse> dernieresVentes,
        List<ProduitResponse> alertesStock) {
}
