package tn.darcraft.erp.utilisateur;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

    Optional<Utilisateur> findByUsernameIgnoreCase(String username);

    Optional<Utilisateur> findFirstByEmailIgnoreCase(String email);

    /** Connexion et mot de passe oublié : nom d'utilisateur ou adresse email (sans tenir compte des majuscules). */
    default Optional<Utilisateur> findByIdentifiant(String identifiant) {
        String id = identifiant == null ? "" : identifiant.trim();
        if (id.isEmpty()) {
            return Optional.empty();
        }
        Optional<Utilisateur> u = findByUsernameIgnoreCase(id);
        return u.isPresent() || !id.contains("@") ? u : findFirstByEmailIgnoreCase(id);
    }

    Optional<Utilisateur> findByReinitialisationJeton(String empreinte);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCaseAndIdNot(String username, Long id);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByRoleAndActifTrue(Role role);

    List<Utilisateur> findAllByOrderByNomAscPrenomAsc();
}
