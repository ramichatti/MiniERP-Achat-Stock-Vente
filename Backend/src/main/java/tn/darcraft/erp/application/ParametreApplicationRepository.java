package tn.darcraft.erp.application;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ParametreApplicationRepository extends JpaRepository<ParametreApplication, Long> {

    Optional<ParametreApplication> findFirstByOrderByIdAsc();
}
