package tn.darcraft.erp.common.sequence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface SequenceRepository extends JpaRepository<SequenceDocument, String> {

    /**
     * Verrou pessimiste (SELECT ... FOR UPDATE) en SQL natif :
     * syntaxe compatible MySQL 8 et MariaDB (XAMPP).
     */
    @Query(value = "select * from sequences_documents where cle = :cle for update", nativeQuery = true)
    Optional<SequenceDocument> findForUpdate(@Param("cle") String cle);
}
