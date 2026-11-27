package tn.darcraft.erp.produit;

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
import tn.darcraft.erp.fournisseur.FournisseurService;
import tn.darcraft.erp.produit.dto.ProduitRequest;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.MouvementStockRepository;
import tn.darcraft.erp.stock.StockService;
import tn.darcraft.erp.stock.TypeMouvement;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class ProduitService {

    private static final Set<String> TRIS_AUTORISES = Set.of(
            "reference", "designation", "prixVenteHT", "prixAchatHT", "quantiteStock", "createdAt");

    private final ProduitRepository repository;
    private final CategorieService categorieService;
    private final FournisseurService fournisseurService;
    private final SequenceService sequenceService;
    private final StockService stockService;
    private final MouvementStockRepository mouvementStockRepository;
    private final CurrentUserService currentUserService;

    @Transactional(readOnly = true)
    public PageResponse<ProduitResponse> rechercher(String q, Long categorieId, Boolean actif, Boolean enAlerte,
                                                    int page, int size, String tri, String sens) {
        String champ = TRIS_AUTORISES.contains(tri) ? tri : "designation";
        Sort sort = Sort.by("desc".equalsIgnoreCase(sens) ? Sort.Direction.DESC : Sort.Direction.ASC, champ);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), sort);
        return PageResponse.of(
                repository.rechercher(Textes.normaliser(q), categorieId, actif, enAlerte, pageable),
                ProduitResponse::from);
    }

    /** Liste légère des produits actifs (sélection dans les ventes et achats). */
    @Transactional(readOnly = true)
    public List<ProduitResponse> selection() {
        return repository.findByActifTrueOrderByDesignationAsc().stream().map(ProduitResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProduitResponse trouver(Long id) {
        return ProduitResponse.from(get(id));
    }

    public ProduitResponse creer(ProduitRequest request) {
        return ProduitResponse.from(creerInterne(request, currentUserService.get(), LocalDateTime.now()));
    }

    /** Création d'un produit avec mouvement de stock initial éventuel. */
    public Produit creerInterne(ProduitRequest request, Utilisateur utilisateur, LocalDateTime date) {
        String reference = Textes.normaliser(request.reference());
        if (reference == null) {
            reference = sequenceService.prochainCode("PRD", 5);
        }
        reference = reference.toUpperCase();
        if (repository.existsByReferenceIgnoreCase(reference)) {
            throw new BusinessException("La référence « " + reference + " » existe déjà");
        }
        Produit p = new Produit();
        p.setReference(reference);
        appliquer(p, request);
        p.setActif(request.actif() == null || request.actif());
        repository.save(p);

        int stockInitial = request.stockInitial() == null ? 0 : request.stockInitial();
        if (stockInitial > 0) {
            stockService.enregistrer(p, TypeMouvement.STOCK_INITIAL, stockInitial, p.getReference(),
                    "Stock initial à la création du produit", utilisateur, date);
        }
        return p;
    }

    public ProduitResponse modifier(Long id, ProduitRequest request) {
        Produit p = get(id);
        String reference = Textes.normaliser(request.reference());
        if (reference != null && !reference.equalsIgnoreCase(p.getReference())) {
            if (repository.existsByReferenceIgnoreCaseAndIdNot(reference, id)) {
                throw new BusinessException("La référence « " + reference + " » existe déjà");
            }
            p.setReference(reference.toUpperCase());
        }
        appliquer(p, request);
        if (request.actif() != null) {
            p.setActif(request.actif());
        }
        return ProduitResponse.from(p);
    }

    public ProduitResponse basculerActif(Long id) {
        Produit p = get(id);
        p.setActif(!p.isActif());
        return ProduitResponse.from(p);
    }

    public void supprimer(Long id) {
        Produit p = get(id);
        if (mouvementStockRepository.existsByProduitId(id)) {
            throw new BusinessException("Ce produit possède un historique (stock, ventes ou achats). "
                    + "Désactivez-le plutôt que de le supprimer.");
        }
        repository.delete(p);
        repository.flush();
    }

    public Produit get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Produit", id));
    }

    private void appliquer(Produit p, ProduitRequest r) {
        p.setDesignation(r.designation().trim());
        p.setDescription(Textes.normaliser(r.description()));
        p.setCategorie(categorieService.get(r.categorieId()));
        p.setFournisseur(r.fournisseurId() == null ? null : fournisseurService.get(r.fournisseurId()));
        p.setOrigine(Textes.normaliser(r.origine()));
        p.setMatiere(Textes.normaliser(r.matiere()));
        p.setUnite(Textes.normaliser(r.unite()) == null ? "Pièce" : r.unite().trim());
        p.setPrixAchatHT(Montants.arrondir(r.prixAchatHT()));
        p.setPrixVenteHT(Montants.arrondir(r.prixVenteHT()));
        p.setTauxTva(r.tauxTva());
        p.setStockMinimum(r.stockMinimum() == null ? 0 : r.stockMinimum());
    }
}
