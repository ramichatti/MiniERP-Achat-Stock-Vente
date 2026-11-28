package tn.darcraft.erp.stock;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitRepository;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.stock.dto.StockResumeResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Point d'entrée unique pour toute modification du stock.
 * Deux écritures seulement : « Entrée achat » (+) et « Sortie vente » (−).
 * Le stock d'un article est toujours égal à la somme de ses écritures.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class StockService {

    private final MouvementStockRepository mouvementRepository;
    private final ProduitRepository produitRepository;

    public MouvementStock enregistrer(Produit produit, TypeMouvement type, int quantite, String referenceDocument,
                                      String motif, Utilisateur utilisateur, LocalDateTime date) {
        if (quantite <= 0) {
            throw new BusinessException("La quantité d'un mouvement de stock doit être strictement positive");
        }
        int avant = produit.getQuantiteStock();
        int apres = avant + type.getSens() * quantite;
        if (apres < 0) {
            throw new BusinessException(String.format(
                    "Stock insuffisant pour « %s » (%s) : disponible %d, demandé %d",
                    produit.getDesignation(), produit.getReference(), avant, quantite));
        }
        produit.setQuantiteStock(apres);

        MouvementStock mouvement = new MouvementStock();
        mouvement.setProduit(produit);
        mouvement.setType(type);
        mouvement.setQuantite(quantite);
        mouvement.setStockAvant(avant);
        mouvement.setStockApres(apres);
        mouvement.setReferenceDocument(referenceDocument);
        mouvement.setMotif(motif);
        mouvement.setUtilisateur(utilisateur);
        mouvement.setDateMouvement(date == null ? LocalDateTime.now() : date);
        return mouvementRepository.save(mouvement);
    }

    /**
     * Suppression d'un document (vente ou achat) : ses écritures de stock sont retirées du journal,
     * puis le stock et les colonnes « stock avant / après » des articles concernés sont recalculés.
     * Refusé si le stock d'un article deviendrait négatif (articles achetés déjà vendus).
     */
    public void supprimerEcritures(String referenceDocument, TypeMouvement type) {
        List<MouvementStock> ecritures = mouvementRepository.findByReferenceDocumentAndType(referenceDocument, type);
        Map<Long, Produit> produits = new LinkedHashMap<>();
        ecritures.forEach(m -> produits.putIfAbsent(m.getProduit().getId(), m.getProduit()));
        mouvementRepository.deleteAll(ecritures);
        mouvementRepository.flush();
        produits.values().forEach(this::recalculer);
    }

    /** Recalcule le journal de tous les articles (ordre chronologique). */
    public void recalculerTout() {
        produitRepository.findAll().forEach(this::recalculer);
    }

    /** Rejoue les écritures d'un article dans l'ordre chronologique : stock avant / après et stock final. */
    private void recalculer(Produit produit) {
        int solde = 0;
        for (MouvementStock m : mouvementRepository.findByProduitIdOrderByDateMouvementAscIdAsc(produit.getId())) {
            m.setStockAvant(solde);
            solde += m.getType().getSens() * m.getQuantite();
            m.setStockApres(solde);
        }
        if (solde < 0) {
            throw new BusinessException(String.format(
                    "Opération impossible : le stock de « %s » (%s) deviendrait négatif (%d). "
                            + "Les articles concernés ont déjà été vendus.",
                    produit.getDesignation(), produit.getReference(), solde));
        }
        produit.setQuantiteStock(solde);
    }

    @Transactional(readOnly = true)
    public PageResponse<MouvementStockResponse> rechercher(String q, Long produitId, TypeMouvement type,
                                                           LocalDate du, LocalDate au, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "dateMouvement").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(mouvementRepository.rechercher(Textes.normaliser(q), produitId, type,
                        du == null ? null : du.atStartOfDay(),
                        au == null ? null : au.plusDays(1).atStartOfDay(),
                        pageable),
                MouvementStockResponse::from);
    }

    @Transactional(readOnly = true)
    public StockResumeResponse resume() {
        return new StockResumeResponse(
                Montants.arrondir(produitRepository.valeurStockAchat()),
                Montants.arrondir(produitRepository.valeurStockVente()),
                produitRepository.totalArticles(),
                produitRepository.countByActifTrue(),
                produitRepository.compterEnAlerte(),
                produitRepository.compterEnRupture());
    }

    @Transactional(readOnly = true)
    public List<ProduitResponse> alertes() {
        return produitRepository.enAlerte().stream().map(ProduitResponse::from).toList();
    }
}
