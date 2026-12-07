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
                   or lower(coalesce(v.notes, '')) like lower(concat('%', :q, '%'))
                   or exists (select 1 from LigneVente l join l.produit pr left join pr.sousCategorie sc
                              where l.vente = v and (lower(pr.designation) like lower(concat('%', :q, '%'))
                   or lower(pr.reference) like lower(concat('%', :q, '%'))
                   or coalesce(pr.codeBarres, '') like concat('%', :q, '%')
                   or lower(pr.categorie.nom) like lower(concat('%', :q, '%'))
                   or lower(coalesce(sc.nom, '')) like lower(concat('%', :q, '%'))
                   or pr.id in :skuIds)))
              and (:du is null or v.dateVente >= :du)
              and (:au is null or v.dateVente < :au)
            """)
    Page<Vente> rechercher(@Param("q") String q,
                           @Param("skuIds") List<Long> skuIds,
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

    /** Ventes des employés (rôle EMPLOYE) sur la période : id, prénom, nom, rôle, nombre de ventes, total TTC (du plus grand au plus petit). */
    @Query("""
            select u.id, u.prenom, u.nom, u.role, count(v), coalesce(sum(v.totalTTC), 0), u.photoVersion
            from Vente v join v.vendeur u
            where v.dateVente >= :du and v.dateVente < :au
              and u.role = tn.darcraft.erp.utilisateur.Role.EMPLOYE
            group by u.id, u.prenom, u.nom, u.role, u.photoVersion
            order by coalesce(sum(v.totalTTC), 0) desc
            """)
    List<Object[]> ventesParVendeur(@Param("du") LocalDateTime du, @Param("au") LocalDateTime au);
}
