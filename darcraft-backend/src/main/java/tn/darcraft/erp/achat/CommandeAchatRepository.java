package tn.darcraft.erp.achat;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public interface CommandeAchatRepository extends JpaRepository<CommandeAchat, Long> {

    @EntityGraph(attributePaths = {"fournisseur", "creePar"})
    @Query("""
            select c from CommandeAchat c
            where (:q is null
                   or lower(c.numero) like lower(concat('%', :q, '%'))
                   or lower(c.fournisseur.raisonSociale) like lower(concat('%', :q, '%')))
              and (:statut is null or c.statut = :statut)
              and (:fournisseurId is null or c.fournisseur.id = :fournisseurId)
            """)
    Page<CommandeAchat> rechercher(@Param("q") String q,
                                   @Param("statut") StatutCommandeAchat statut,
                                   @Param("fournisseurId") Long fournisseurId,
                                   Pageable pageable);

    boolean existsByFournisseurId(Long fournisseurId);

    long countByStatut(StatutCommandeAchat statut);

    @Query("""
            select coalesce(sum(c.totalTTC), 0) from CommandeAchat c
            where c.statut = :statut and c.dateReception >= :du and c.dateReception < :au
            """)
    BigDecimal sommeReceptions(@Param("statut") StatutCommandeAchat statut,
                               @Param("du") LocalDateTime du,
                               @Param("au") LocalDateTime au);
}
