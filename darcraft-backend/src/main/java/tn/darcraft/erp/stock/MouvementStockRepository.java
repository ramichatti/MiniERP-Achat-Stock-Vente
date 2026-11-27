package tn.darcraft.erp.stock;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface MouvementStockRepository extends JpaRepository<MouvementStock, Long> {

    @EntityGraph(attributePaths = {"produit", "utilisateur"})
    @Query("""
            select m from MouvementStock m
            where (:produitId is null or m.produit.id = :produitId)
              and (:type is null or m.type = :type)
              and (:q is null
                   or lower(m.produit.designation) like lower(concat('%', :q, '%'))
                   or lower(m.produit.reference) like lower(concat('%', :q, '%'))
                   or lower(coalesce(m.referenceDocument, '')) like lower(concat('%', :q, '%')))
              and (:du is null or m.dateMouvement >= :du)
              and (:au is null or m.dateMouvement < :au)
            """)
    Page<MouvementStock> rechercher(@Param("q") String q,
                                    @Param("produitId") Long produitId,
                                    @Param("type") TypeMouvement type,
                                    @Param("du") LocalDateTime du,
                                    @Param("au") LocalDateTime au,
                                    Pageable pageable);

    boolean existsByProduitId(Long produitId);
}
