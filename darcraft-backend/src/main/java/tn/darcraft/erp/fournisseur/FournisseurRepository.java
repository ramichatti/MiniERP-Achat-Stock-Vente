package tn.darcraft.erp.fournisseur;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FournisseurRepository extends JpaRepository<Fournisseur, Long> {

    @Query("""
            select f from Fournisseur f
            where (:q is null
                   or lower(f.raisonSociale) like lower(concat('%', :q, '%'))
                   or lower(f.code) like lower(concat('%', :q, '%'))
                   or lower(coalesce(f.ville, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(f.specialite, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(f.matriculeFiscal, '')) like lower(concat('%', :q, '%')))
              and (:actif is null or f.actif = :actif)
            order by f.raisonSociale
            """)
    List<Fournisseur> rechercher(@Param("q") String q, @Param("actif") Boolean actif);

    boolean existsByMatriculeFiscalIgnoreCase(String matriculeFiscal);

    boolean existsByMatriculeFiscalIgnoreCaseAndIdNot(String matriculeFiscal, Long id);

    long countByActifTrue();
}
