package tn.darcraft.erp.produit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.produit.dto.CategorieRequest;
import tn.darcraft.erp.produit.dto.CategorieResponse;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class CategorieService {

    private final CategorieRepository repository;
    private final ProduitRepository produitRepository;

    @Transactional(readOnly = true)
    public List<CategorieResponse> lister() {
        Map<Long, Long> compteurs = new HashMap<>();
        for (Object[] ligne : produitRepository.compterParCategorie()) {
            compteurs.put((Long) ligne[0], ((Number) ligne[1]).longValue());
        }
        return repository.findAllByOrderByNomAsc().stream()
                .map(c -> CategorieResponse.from(c, compteurs.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    public CategorieResponse creer(CategorieRequest request) {
        String nom = request.nom().trim();
        if (repository.existsByNomIgnoreCase(nom)) {
            throw new BusinessException("La catégorie « " + nom + " » existe déjà");
        }
        Categorie c = repository.save(new Categorie(nom, Textes.normaliser(request.description())));
        return CategorieResponse.from(c, 0);
    }

    public CategorieResponse modifier(Long id, CategorieRequest request) {
        Categorie c = get(id);
        String nom = request.nom().trim();
        if (repository.existsByNomIgnoreCaseAndIdNot(nom, id)) {
            throw new BusinessException("La catégorie « " + nom + " » existe déjà");
        }
        c.setNom(nom);
        c.setDescription(Textes.normaliser(request.description()));
        return CategorieResponse.from(c, 0);
    }

    public void supprimer(Long id) {
        Categorie c = get(id);
        if (produitRepository.existsByCategorieId(id)) {
            throw new BusinessException("Impossible de supprimer : des produits sont rattachés à cette catégorie");
        }
        repository.delete(c);
    }

    public Categorie get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Catégorie", id));
    }
}
