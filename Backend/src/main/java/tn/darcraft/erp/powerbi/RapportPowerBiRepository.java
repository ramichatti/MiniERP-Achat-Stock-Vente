package tn.darcraft.erp.powerbi;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RapportPowerBiRepository extends JpaRepository<RapportPowerBi, Long> {

    List<RapportPowerBi> findAllByOrderByNomAsc();

    List<RapportPowerBi> findByActifTrueOrderByNomAsc();
}
