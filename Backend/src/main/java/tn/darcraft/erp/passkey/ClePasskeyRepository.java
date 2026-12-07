package tn.darcraft.erp.passkey;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClePasskeyRepository extends JpaRepository<ClePasskey, Long> {

    @EntityGraph(attributePaths = "utilisateur")
    Optional<ClePasskey> findByCredentialId(String credentialId);

    List<ClePasskey> findByUtilisateurIdOrderByCreatedAtDesc(Long utilisateurId);

    Optional<ClePasskey> findByIdAndUtilisateurId(Long id, Long utilisateurId);
}
