package tn.darcraft.erp.charge;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ChargeRepository extends JpaRepository<Charge, Long> {

    /** Charges d'une période (dates incluses), les plus récentes d'abord. */
    @EntityGraph(attributePaths = {"creePar"})
    List<Charge> findByDateChargeBetweenOrderByDateChargeDescIdDesc(LocalDate du, LocalDate au);
}
