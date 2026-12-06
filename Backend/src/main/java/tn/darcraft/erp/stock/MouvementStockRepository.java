package tn.darcraft.erp.stock;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MouvementStockRepository extends JpaRepository<MouvementStock, Long> {

    /** Date de la dernière écriture de chaque article : [id de l'article, date]. */
    @Query("select m.produit.id, max(m.dateMouvement) from MouvementStock m where m.produit.id in :ids group by m.produit.id")
    List<Object[]> dernieresEcritures(@Param("ids") List<Long> ids);

    @EntityGraph(attributePaths = {"produit", "utilisateur"})
    @Query("""
            select m from MouvementStock m
            where (:produitId is null or m.produit.id = :produitId)
              and (:type is null or m.type = :type)
              and (:q is null
                   or lower(m.produit.designation) like lower(concat('%', :q, '%'))
                   or lower(m.produit.reference) like lower(concat('%', :q, '%'))
                   or coalesce(m.produit.codeBarres, '') like concat('%', :q, '%')
                   or lower(m.produit.categorie.nom) like lower(concat('%', :q, '%'))
                   or m.produit.id in :skuIds
                   or lower(coalesce(m.referenceDocument, '')) like lower(concat('%', :q, '%')))
              and (:du is null or m.dateMouvement >= :du)
              and (:au is null or m.dateMouvement < :au)
            """)
    Page<MouvementStock> rechercher(@Param("q") String q,
                                    @Param("skuIds") List<Long> skuIds,
                                    @Param("produitId") Long produitId,
                                    @Param("type") TypeMouvement type,
                                    @Param("du") LocalDateTime du,
                                    @Param("au") LocalDateTime au,
                                    Pageable pageable);

    boolean existsByProduitId(Long produitId);

    @EntityGraph(attributePaths = {"produit"})
    List<MouvementStock> findByReferenceDocumentAndType(String referenceDocument, TypeMouvement type);

    List<MouvementStock> findByProduitIdOrderByDateMouvementAscIdAsc(Long produitId);

    @EntityGraph(attributePaths = {"produit", "utilisateur"})
    List<MouvementStock> findTop8ByOrderByDateMouvementDescIdDesc();

    /** Nombre de pièces entrées (achats) ou sorties (ventes) sur une période. */
    @Query("select coalesce(sum(m.quantite), 0) from MouvementStock m "
            + "where m.type = :type and m.dateMouvement >= :du and m.dateMouvement < :au")
    long quantites(@Param("type") TypeMouvement type, @Param("du") LocalDateTime du, @Param("au") LocalDateTime au);
}
