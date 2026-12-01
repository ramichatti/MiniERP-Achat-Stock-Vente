package tn.darcraft.erp.produit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface ProduitRepository extends JpaRepository<Produit, Long> {

    @EntityGraph(attributePaths = {"categorie", "sousCategorie", "fournisseur"})
    @Query("""
            select p from Produit p
            where (:q is null
                   or lower(p.designation) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%'))
                   or lower(p.reference) like lower(concat('%', :q, '%'))
                   or coalesce(p.codeBarres, '') like concat('%', :q, '%')
                   or lower(coalesce(p.origine, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.matiere, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.couleur, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.design, '')) like lower(concat('%', :q, '%')))
              and (:categorieId is null or p.categorie.id = :categorieId)
              and (:actif is null or p.actif = :actif)
              and (:enRupture is null or :enRupture = false or p.quantiteStock <= 0)
            """)
    Page<Produit> rechercher(@Param("q") String q,
                             @Param("categorieId") Long categorieId,
                             @Param("actif") Boolean actif,
                             @Param("enRupture") Boolean enRupture,
                             Pageable pageable);

    @EntityGraph(attributePaths = {"categorie", "sousCategorie", "fournisseur"})
    List<Produit> findByActifTrueOrderByDesignationAsc();

    @EntityGraph(attributePaths = {"categorie", "sousCategorie", "fournisseur"})
    /** Articles actifs en rupture (stock à 0). */
    @Query("select p from Produit p where p.actif = true and p.quantiteStock <= 0 order by p.designation asc")
    List<Produit> enRupture();

    /** Alertes de stock : articles actifs dont le stock est au seuil de quantité ou en dessous (rupture comprise). */
    @EntityGraph(attributePaths = {"categorie", "sousCategorie", "fournisseur"})
    @Query("select p from Produit p where p.actif = true and (p.quantiteStock <= 0 or p.quantiteStock <= p.seuilQuantite) "
            + "order by p.quantiteStock asc, p.designation asc")
    List<Produit> sousSeuil();

    boolean existsByReferenceIgnoreCase(String reference);

    boolean existsByCodeBarresAndIdNot(String codeBarres, Long id);

    boolean existsByCodeBarres(String codeBarres);

    List<Produit> findByCodeBarresIsNull();

    boolean existsByReferenceIgnoreCaseAndIdNot(String reference, Long id);

    boolean existsByCategorieId(Long categorieId);

    boolean existsBySousCategorieId(Long sousCategorieId);

    boolean existsByFournisseurId(Long fournisseurId);

    long countByActifTrue();

    @Query("select count(p) from Produit p where p.actif = true and p.quantiteStock <= 0")
    long compterEnRupture();

    @Query("select coalesce(sum(p.quantiteStock), 0) from Produit p where p.actif = true")
    long totalArticles();

    @Query("select coalesce(sum(p.prixAchatHT * p.quantiteStock), 0) from Produit p where p.actif = true")
    BigDecimal valeurStockAchat();

    @Query("select coalesce(sum(p.prixVenteHT * p.quantiteStock), 0) from Produit p where p.actif = true")
    BigDecimal valeurStockVente();

    @Query("select p.categorie.id, count(p) from Produit p group by p.categorie.id")
    List<Object[]> compterParCategorie();

    @Query("select s.id, count(p) from Produit p join p.sousCategorie s group by s.id")
    List<Object[]> compterParSousCategorie();
}
