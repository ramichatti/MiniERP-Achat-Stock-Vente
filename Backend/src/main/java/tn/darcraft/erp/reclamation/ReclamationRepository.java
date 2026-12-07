package tn.darcraft.erp.reclamation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReclamationRepository extends JpaRepository<Reclamation, Long> {

    /** Recherche (n°, objet, description, auteur), filtrée par statut et, pour un employé, par auteur. */
    @EntityGraph(attributePaths = {"auteur", "traitePar"})
    @Query("""
            select r from Reclamation r join r.auteur a
            where (:statut is null or r.statut = :statut)
              and (:auteurId is null or a.id = :auteurId)
              and (:q is null or lower(r.numero) like :q escape '\\' or lower(r.objet) like :q escape '\\'
                   or lower(r.description) like :q escape '\\' or lower(concat(a.prenom, ' ', a.nom)) like :q escape '\\')
            """)
    Page<Reclamation> rechercher(@Param("statut") StatutReclamation statut, @Param("auteurId") Long auteurId,
                                 @Param("q") String q, Pageable pageable);

    long countByStatut(StatutReclamation statut);

    long countByAuteurIdAndStatut(Long auteurId, StatutReclamation statut);
}
