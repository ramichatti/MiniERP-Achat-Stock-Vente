package tn.darcraft.erp.visage;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VisageUtilisateurRepository extends JpaRepository<VisageUtilisateur, Long> {

    Optional<VisageUtilisateur> findByUtilisateurId(Long utilisateurId);

    /** Comptes qui ont configuré Face ID (badge « vérifié » des listes). */
    @Query("select v.utilisateur.id from VisageUtilisateur v")
    List<Long> idsUtilisateurs();

    @EntityGraph(attributePaths = "utilisateur")
    List<VisageUtilisateur> findAllByUtilisateurActifTrue();
}
