package tn.darcraft.erp.dashboard;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.dashboard.dto.DashboardResponse;

/** Tableau de bord (chiffre d'affaires, ventes, écritures) : réservé à l'administrateur. */
@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService service;

    @GetMapping
    public DashboardResponse indicateurs() {
        return service.indicateurs();
    }
}
