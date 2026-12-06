package tn.darcraft.erp.stock;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.application.AlertesAdminService;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitRepository;
import tn.darcraft.erp.produit.RechercheSku;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.dto.CasseRequest;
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
 * Trois écritures seulement : « Entrée achat » (+), « Sortie vente » (−) et « Sortie casse » (−).
 * Le stock d'un article est toujours égal à la somme de ses écritures.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class StockService {

    private final MouvementStockRepository mouvementRepository;
    private final RechercheSku rechercheSku;
    private final ProduitRepository produitRepository;
    private final SequenceService sequenceService;
    private final CurrentUserService currentUserService;
    private final AlertesAdminService alertesAdminService;

    public MouvementStock enregistrer(Produit produit, TypeMouvement type, int quantite, String referenceDocument,
                                      String motif, Utilisateur utilisateur, LocalDateTime date) {
        if (quantite <= 0) {
            throw new BusinessException("La quantité d'un mouvement de stock doit être strictement positive");
        }
        int avant = produit.getQuantiteStock();
        int apres = avant + type.getSens() * quantite;
        if (apres < 0) {
            throw new BusinessException("Stock insuffisant pour « {0} » ({1}) : disponible {2}, demandé {3}",
                    produit.getDesignation(), produit.getReference(), avant, quantite);
        }
        produit.setQuantiteStock(apres);
        int seuil = Math.max(produit.getSeuilQuantite(), 0);
        if (type.getSens() < 0 && produit.isActif() && avant > seuil && apres <= seuil) {
            alertesAdminService.seuilAtteint(produit);
        }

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
     * Article cassé en magasin : la quantité sort du stock (écriture « Sortie casse », n° CAS-2026-00001).
     * Le coût unitaire (CMUP) ne change pas ; refusé si le stock est insuffisant.
     */
    public MouvementStockResponse declarerCasse(CasseRequest request) {
        Produit produit = produitRepository.findById(request.produitId())
                .orElseThrow(() -> NotFoundException.of("Produit", request.produitId()));
        Utilisateur utilisateur = currentUserService.get();
        LocalDateTime maintenant = LocalDateTime.now();
        String numero = sequenceService.prochainNumeroAnnuel("CAS", maintenant.getYear());
        MouvementStock mouvement = enregistrer(produit, TypeMouvement.SORTIE_CASSE, request.quantite(), numero,
                request.motif().trim(), utilisateur, maintenant);
        log.info("Casse {} : {} x {} ({}) déclarée par {}", numero, request.quantite(), produit.getDesignation(),
                produit.getReference(), utilisateur.getUsername());
        alertesAdminService.casseDeclaree(numero, produit, request.quantite(), request.motif().trim(), utilisateur,
                maintenant);
        return MouvementStockResponse.from(mouvement);
    }

    /** Annule une casse déclarée par erreur : l'écriture est retirée et l'article revient en stock. */
    public void annulerCasse(Long mouvementId) {
        MouvementStock mouvement = mouvementRepository.findById(mouvementId)
                .orElseThrow(() -> NotFoundException.of("Écriture de stock", mouvementId));
        if (mouvement.getType() != TypeMouvement.SORTIE_CASSE) {
            throw new BusinessException("Seule une écriture « Sortie casse » peut être annulée");
        }
        supprimerEcritures(mouvement.getReferenceDocument(), TypeMouvement.SORTIE_CASSE);
        log.info("Casse {} annulée par {}", mouvement.getReferenceDocument(), currentUserService.get().getUsername());
    }

    /**
     * Suppression d'un document (vente, achat ou casse) : ses écritures de stock sont retirées du journal,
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
            throw new BusinessException(
                    "Opération impossible : le stock de « {0} » ({1}) deviendrait négatif ({2}). "
                            + "Les articles concernés ont déjà été vendus.",
                    produit.getDesignation(), produit.getReference(), solde);
        }
        produit.setQuantiteStock(solde);
    }

    @Transactional(readOnly = true)
    public PageResponse<MouvementStockResponse> rechercher(String q, Long produitId, TypeMouvement type,
                                                           LocalDate du, LocalDate au, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "dateMouvement").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(mouvementRepository.rechercher(Textes.normaliser(q), rechercheSku.ids(Textes.normaliser(q)), produitId, type,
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
                produitRepository.compterEnRupture());
    }

    @Transactional(readOnly = true)
    public List<ProduitResponse> alertes() {
        List<Produit> produits = produitRepository.sousSeuil();
        if (produits.isEmpty()) {
            return List.of();
        }
        // Date de l'alerte = dernière écriture de stock de l'article (vente, casse… qui l'a fait passer sous le seuil)
        Map<Long, LocalDateTime> dates = new java.util.HashMap<>();
        for (Object[] ligne : mouvementRepository.dernieresEcritures(produits.stream().map(Produit::getId).toList())) {
            dates.put((Long) ligne[0], (LocalDateTime) ligne[1]);
        }
        return produits.stream().map(p -> ProduitResponse.from(p, dates.get(p.getId()))).toList();
    }
}
