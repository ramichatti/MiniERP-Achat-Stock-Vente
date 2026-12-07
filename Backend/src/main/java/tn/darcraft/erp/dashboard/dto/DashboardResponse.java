package tn.darcraft.erp.dashboard.dto;

import tn.darcraft.erp.achat.dto.CommandeAchatResponse;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.vente.dto.VenteResponse;

import java.math.BigDecimal;
import java.util.List;

/**
 * Indicateurs du tableau de bord. Gain net = ventes (TTC encaissé) - achats (montant payé aux fournisseurs),
 * calculé par l'écran à partir des totaux de chaque période.
 */
public record DashboardResponse(
        BigDecimal chiffreAffairesJour,
        BigDecimal chiffreAffairesMois,
        BigDecimal chiffreAffairesMoisPrecedent,
        long ventesJour,
        long ventesMois,
        BigDecimal panierMoyen,
        BigDecimal achatsMois,
        BigDecimal achatsMoisPrecedent,
        long nombreAchatsMois,
        long achatsJour,
        BigDecimal valeurStock,
        long produitsActifs,
        long produitsEnRupture,
        long fournisseursActifs,
        /* Pièces entrées par les achats / sorties par les ventes depuis le début du mois. */
        long entreesMois,
        long sortiesMois,
        /* Totaux pour le bilan « Cette année » et « Depuis le début ». */
        BigDecimal ventesAnnee,
        BigDecimal achatsAnnee,
        BigDecimal ventesTotal,
        BigDecimal achatsTotal,
        List<SerieDto> ventes30Jours,
        List<SerieDto> achats30Jours,
        List<SerieDto> ventesParCategorie,
        List<TopProduitDto> topProduits,
        List<VenteResponse> dernieresVentes,
        /* Articles en rupture (stock à 0), à racheter. */
        List<ProduitResponse> alertesStock,
        List<CommandeAchatResponse> derniersAchats,
        List<MouvementStockResponse> derniersMouvements,
        /* Ventes par employé : mois en cours et année en cours. */
        List<VenteEmployeDto> ventesParEmployeMois,
        List<VenteEmployeDto> ventesParEmployeAnnee) {
}
