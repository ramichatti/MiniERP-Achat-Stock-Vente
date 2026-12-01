package tn.darcraft.erp.vente;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface VenteRepository extends JpaRepository<Vente, Long> {

    @EntityGraph(attributePaths = {"vendeur"})
    @Query("""
            select v from Vente v
            where (:q is null
                   or lower(v.numero) like lower(concat('%', :q, '%'))
                   or lower(coalesce(v.notes, '')) like lower(concat('%', :q, '%')))
              and (:du is null or v.dateVente >= :du)
              and (:au is null or v.dateVente < :au)
            """)
    Page<Vente> rechercher(@Param("q") String q,
                           @Param("du") LocalDateTime du,
                           @Param("au") LocalDateTime au,
                           Pageable pageable);

    @Query("select coalesce(sum(v.totalTTC), 0) from Vente v where v.dateVente >= :du and v.dateVente < :au")
    BigDecimal sommeTTC(@Param("du") LocalDateTime du, @Param("au") LocalDateTime au);

    /** Total des ventes depuis le début (gain net « depuis le début »). */
    @Query("select coalesce(sum(v.totalTTC), 0) from Vente v")
    BigDecimal sommeTotale();

    @Query("select count(v) from Vente v where v.dateVente >= :du and v.dateVente < :au")
    long compter(@Param("du") LocalDateTime du, @Param("au") LocalDateTime au);

    @Query("select v.dateVente, v.totalTTC from Vente v where v.dateVente >= :du order by v.dateVente")
    List<Object[]> montantsDepuis(@Param("du") LocalDateTime du);

    @EntityGraph(attributePaths = {"vendeur"})
    List<Vente> findTop6ByOrderByDateVenteDesc();
}
