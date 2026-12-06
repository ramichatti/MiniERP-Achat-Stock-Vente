package tn.darcraft.erp.produit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.produit.dto.CategorieRequest;
import tn.darcraft.erp.produit.dto.CategorieResponse;
import tn.darcraft.erp.produit.dto.SousCategorieRequest;
import tn.darcraft.erp.produit.dto.SousCategorieResponse;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CategorieService {

    private final CategorieRepository repository;
    private final SousCategorieRepository sousCategorieRepository;
    private final ProduitRepository produitRepository;

    /** Catégories avec leurs sous-catégories et le nombre d'articles de chacune. */
    @Transactional(readOnly = true)
    public List<CategorieResponse> lister() {
        Map<Long, Long> compteurs = compter(produitRepository.compterParCategorie());
        Map<Long, Long> compteursSous = compter(produitRepository.compterParSousCategorie());
        Map<Long, List<SousCategorieResponse>> sousParCategorie = sousCategorieRepository.findAllByOrderByNomAsc().stream()
                .map(s -> SousCategorieResponse.from(s, compteursSous.getOrDefault(s.getId(), 0L)))
                .collect(Collectors.groupingBy(SousCategorieResponse::categorieId));
        return repository.findAllByOrderByNomAsc().stream()
                .map(c -> CategorieResponse.from(c, compteurs.getOrDefault(c.getId(), 0L),
                        sousParCategorie.getOrDefault(c.getId(), List.of())))
                .toList();
    }

    private static Map<Long, Long> compter(List<Object[]> lignes) {
        Map<Long, Long> m = new HashMap<>();
        for (Object[] ligne : lignes) {
            if (ligne[0] != null) {
                m.put((Long) ligne[0], ((Number) ligne[1]).longValue());
            }
        }
        return m;
    }

    public CategorieResponse creer(CategorieRequest request) {
        String nom = request.nom().trim();
        if (repository.existsByNomIgnoreCase(nom)) {
            throw new BusinessException("La catégorie « {0} » existe déjà", nom);
        }
        Categorie c = repository.save(new Categorie(nom, Textes.normaliser(request.description())));
        return CategorieResponse.from(c, 0);
    }

    public CategorieResponse modifier(Long id, CategorieRequest request) {
        Categorie c = get(id);
        String nom = request.nom().trim();
        if (repository.existsByNomIgnoreCaseAndIdNot(nom, id)) {
            throw new BusinessException("La catégorie « {0} » existe déjà", nom);
        }
        c.setNom(nom);
        c.setDescription(Textes.normaliser(request.description()));
        return CategorieResponse.from(c, 0);
    }

    /** Supprime la catégorie (et ses sous-catégories) si aucun article n'y est rattaché. */
    public void supprimer(Long id) {
        Categorie c = get(id);
        if (produitRepository.existsByCategorieId(id)) {
            throw new BusinessException("Impossible de supprimer : des produits sont rattachés à cette catégorie");
        }
        sousCategorieRepository.deleteAll(sousCategorieRepository.findByCategorieId(id));
        repository.delete(c);
    }

    public Categorie get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Catégorie", id));
    }

    // ---------------------------------------------------------------- Sous-catégories

    public SousCategorieResponse creerSousCategorie(SousCategorieRequest request) {
        Categorie c = get(request.categorieId());
        String nom = request.nom().trim();
        if (sousCategorieRepository.existsByCategorieIdAndNomIgnoreCase(c.getId(), nom)) {
            throw new BusinessException("La sous-catégorie « {0} » existe déjà dans cette catégorie", nom);
        }
        SousCategorie s = sousCategorieRepository.save(new SousCategorie(c, nom, Textes.normaliser(request.description())));
        return SousCategorieResponse.from(s, 0);
    }

    public SousCategorieResponse modifierSousCategorie(Long id, SousCategorieRequest request) {
        SousCategorie s = getSousCategorie(id);
        Categorie c = get(request.categorieId());
        String nom = request.nom().trim();
        if (sousCategorieRepository.existsByCategorieIdAndNomIgnoreCaseAndIdNot(c.getId(), nom, id)) {
            throw new BusinessException("La sous-catégorie « {0} » existe déjà dans cette catégorie", nom);
        }
        if (!c.getId().equals(s.getCategorie().getId()) && produitRepository.existsBySousCategorieId(id)) {
            throw new BusinessException("Impossible de changer de catégorie : des articles sont rattachés à cette sous-catégorie");
        }
        s.setCategorie(c);
        s.setNom(nom);
        s.setDescription(Textes.normaliser(request.description()));
        return SousCategorieResponse.from(s, 0);
    }

    public void supprimerSousCategorie(Long id) {
        SousCategorie s = getSousCategorie(id);
        if (produitRepository.existsBySousCategorieId(id)) {
            throw new BusinessException("Impossible de supprimer : des articles sont rattachés à cette sous-catégorie");
        }
        sousCategorieRepository.delete(s);
    }

    public SousCategorie getSousCategorie(Long id) {
        return sousCategorieRepository.findById(id).orElseThrow(() -> NotFoundException.of("Sous-catégorie", id));
    }
}
