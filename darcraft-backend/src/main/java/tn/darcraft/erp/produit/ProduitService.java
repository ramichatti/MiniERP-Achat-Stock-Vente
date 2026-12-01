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
import tn.darcraft.erp.stock.MouvementStockRepository;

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
    private final MouvementStockRepository mouvementStockRepository;

    @Transactional(readOnly = true)
    public PageResponse<ProduitResponse> rechercher(String q, Long categorieId, Boolean actif, Boolean enRupture,
                                                    int page, int size, String tri, String sens) {
        String champ = TRIS_AUTORISES.contains(tri) ? tri : "designation";
        Sort sort = Sort.by("desc".equalsIgnoreCase(sens) ? Sort.Direction.DESC : Sort.Direction.ASC, champ);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), sort);
        return PageResponse.of(
                repository.rechercher(Textes.normaliser(q), categorieId, actif, enRupture, pageable),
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
        return ProduitResponse.from(creerInterne(request));
    }

    /** Création d'un article : son stock part de 0 et n'augmente que par un achat. */
    public Produit creerInterne(ProduitRequest request) {
        String reference = Textes.normaliser(request.reference());
        if (reference == null) {
            reference = sequenceService.prochainCode("PRD", 5);
        }
        reference = reference.toUpperCase();
        if (repository.existsByReferenceIgnoreCase(reference)) {
            throw new BusinessException("La référence « {0} » existe déjà", reference);
        }
        Produit p = new Produit();
        p.setReference(reference);
        appliquer(p, request);
        p.setActif(request.actif() == null || request.actif());
        p = repository.save(p);
        // Pas de code-barres saisi : code EAN-13 interne construit à partir de l'identifiant
        if (p.getCodeBarres() == null) {
            p.setCodeBarres(Ean13.interne(p.getId()));
        }
        return p;
    }

    public ProduitResponse modifier(Long id, ProduitRequest request) {
        Produit p = get(id);
        String reference = Textes.normaliser(request.reference());
        if (reference != null && !reference.equalsIgnoreCase(p.getReference())) {
            if (repository.existsByReferenceIgnoreCaseAndIdNot(reference, id)) {
                throw new BusinessException("La référence « {0} » existe déjà", reference);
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

    /** Code-barres saisi : EAN-13 valide et unique. Vide : on garde l'actuel (ou un code interne à la création). */
    private void appliquerCodeBarres(Produit p, String code) {
        if (code == null || code.equals(p.getCodeBarres())) {
            return;
        }
        if (!Ean13.estValide(code)) {
            throw new BusinessException("Code-barres EAN-13 invalide : vérifiez le chiffre de contrôle ({0})", code);
        }
        boolean pris = p.getId() == null ? repository.existsByCodeBarres(code) : repository.existsByCodeBarresAndIdNot(code, p.getId());
        if (pris) {
            throw new BusinessException("Le code-barres {0} est déjà utilisé par un autre article", code);
        }
        p.setCodeBarres(code);
    }

    private void appliquer(Produit p, ProduitRequest r) {
        // Champs de la fiche article (écran) : toujours appliqués, un champ vidé est effacé.
        p.setDesignation(r.designation().trim());
        p.setDescription(Textes.normaliser(r.description()));
        p.setCategorie(categorieService.get(r.categorieId()));
        p.setSousCategorie(null);
        if (r.sousCategorieId() != null) {
            SousCategorie s = categorieService.getSousCategorie(r.sousCategorieId());
            if (!s.getCategorie().getId().equals(r.categorieId())) {
                throw new BusinessException("La sous-catégorie ne correspond pas à la catégorie choisie");
            }
            p.setSousCategorie(s);
        }
        p.setCouleur(Textes.normaliser(r.couleur()));
        p.setDesign(Textes.normaliser(r.design()));
        p.setSeuilQuantite(r.seuilQuantite() == null ? 0 : r.seuilQuantite());
        appliquerCodeBarres(p, Textes.normaliser(r.codeBarres()));
        // Champs facultatifs : modifiés seulement s'ils sont envoyés. Ainsi, modifier la fiche n'efface ni le
        // fournisseur (renseigné par le premier achat) ni le coût unitaire (CMUP calculé par les achats).
        if (r.fournisseurId() != null) {
            p.setFournisseur(fournisseurService.get(r.fournisseurId()));
        }
        if (r.origine() != null) {
            p.setOrigine(Textes.normaliser(r.origine()));
        }
        if (r.matiere() != null) {
            p.setMatiere(Textes.normaliser(r.matiere()));
        }
        if (Textes.normaliser(r.unite()) != null) {
            p.setUnite(r.unite().trim());
        }
        if (r.prixAchatHT() != null) {
            p.setPrixAchatHT(Montants.arrondir(r.prixAchatHT()));
        }
        if (r.prixVenteHT() != null) {
            p.setPrixVenteHT(Montants.arrondir(r.prixVenteHT()));
        }
        if (r.tauxTva() != null) {
            p.setTauxTva(r.tauxTva());
        }
    }
}
