package tn.darcraft.erp.produit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SousCategorieRepository extends JpaRepository<SousCategorie, Long> {

    List<SousCategorie> findAllByOrderByNomAsc();

    List<SousCategorie> findByCategorieId(Long categorieId);

    boolean existsByCategorieIdAndNomIgnoreCase(Long categorieId, String nom);

    boolean existsByCategorieIdAndNomIgnoreCaseAndIdNot(Long categorieId, String nom, Long id);
}
