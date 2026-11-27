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
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitRepository;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.dto.AjustementRequest;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.stock.dto.StockResumeResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Point d'entrée unique pour toute modification du stock :
 * chaque variation est tracée dans un mouvement (stock avant / après, document, utilisateur).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class StockService {

    private final MouvementStockRepository mouvementRepository;
    private final ProduitRepository produitRepository;
    private final SequenceService sequenceService;
    private final CurrentUserService currentUserService;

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

    /** Ajustement d'inventaire : écart entre stock théorique et quantité comptée. */
    public MouvementStockResponse ajuster(AjustementRequest request) {
        Produit produit = produitRepository.findById(request.produitId())
                .orElseThrow(() -> NotFoundException.of("Produit", request.produitId()));
        int ecart = request.quantiteConstatee() - produit.getQuantiteStock();
        if (ecart == 0) {
            throw new BusinessException("La quantité constatée est identique au stock actuel : aucun ajustement nécessaire");
        }
        TypeMouvement type = ecart > 0 ? TypeMouvement.AJUSTEMENT_POSITIF : TypeMouvement.AJUSTEMENT_NEGATIF;
        LocalDateTime maintenant = LocalDateTime.now();
        String reference = sequenceService.prochainNumeroAnnuel("AJS", maintenant.getYear());
        MouvementStock m = enregistrer(produit, type, Math.abs(ecart), reference, request.motif().trim(),
                currentUserService.get(), maintenant);
        return MouvementStockResponse.from(m);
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
