package tn.darcraft.erp.achat;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface CommandeAchatRepository extends JpaRepository<CommandeAchat, Long> {

    @EntityGraph(attributePaths = {"fournisseur", "creePar"})
    @Query("""
            select c from CommandeAchat c
            where (:q is null
                   or lower(c.numero) like lower(concat('%', :q, '%'))
                   or lower(c.fournisseur.raisonSociale) like lower(concat('%', :q, '%'))
                   or exists (select 1 from LigneCommandeAchat l join l.produit pr left join pr.sousCategorie sc
                              where l.commande = c and (lower(pr.designation) like lower(concat('%', :q, '%'))
                   or lower(pr.reference) like lower(concat('%', :q, '%'))
                   or coalesce(pr.codeBarres, '') like concat('%', :q, '%')
                   or lower(pr.categorie.nom) like lower(concat('%', :q, '%'))
                   or lower(coalesce(sc.nom, '')) like lower(concat('%', :q, '%'))
                   or pr.id in :skuIds)))
              and (:fournisseurId is null or c.fournisseur.id = :fournisseurId)
              and (:du is null or c.dateAchat >= :du)
              and (:au is null or c.dateAchat <= :au)
            """)
    Page<CommandeAchat> rechercher(@Param("q") String q,
                                   @Param("skuIds") List<Long> skuIds,
                                   @Param("fournisseurId") Long fournisseurId,
                                   @Param("du") LocalDate du,
                                   @Param("au") LocalDate au,
                                   Pageable pageable);

    boolean existsByFournisseurId(Long fournisseurId);

    @EntityGraph(attributePaths = {"fournisseur", "creePar"})
    List<CommandeAchat> findTop5ByOrderByDateAchatDescIdDesc();

    @Query("select coalesce(sum(c.montantTotal), 0) from CommandeAchat c where c.dateAchat >= :du and c.dateAchat <= :au")
    BigDecimal somme(@Param("du") LocalDate du, @Param("au") LocalDate au);

    /** Total des achats depuis le début (gain net « depuis le début »). */
    @Query("select coalesce(sum(c.montantTotal), 0) from CommandeAchat c")
    BigDecimal sommeTotale();

    /** Montant de chaque achat depuis une date (courbe des achats jour par jour). */
    @Query("select c.dateAchat, c.montantTotal from CommandeAchat c where c.dateAchat >= :du")
    List<Object[]> montantsDepuis(@Param("du") LocalDate du);

    @Query("select count(c) from CommandeAchat c where c.dateAchat >= :du and c.dateAchat <= :au")
    long compter(@Param("du") LocalDate du, @Param("au") LocalDate au);
}
