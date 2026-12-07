package tn.darcraft.erp.reclamation;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.reclamation.dto.ReclamationDtos;

/**
 * Réclamations : l'employé crée et suit les siennes ; l'administrateur les traite.
 * Module activable dans Paramètres de l'application › Modules (RECLAMATIONS).
 */
@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationController {

    private final ReclamationService service;

    @GetMapping
    public PageResponse<ReclamationDtos.Vue> rechercher(
            @RequestParam(required = false) StatutReclamation statut,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return service.rechercher(statut, q, page, size);
    }

    @GetMapping("/compteurs")
    public ReclamationDtos.Compteurs compteurs() {
        return service.compteurs();
    }

    @GetMapping("/{id}")
    public ReclamationDtos.Vue lire(@PathVariable Long id) {
        return service.lire(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReclamationDtos.Vue creer(@Valid @RequestBody ReclamationDtos.Creation request) {
        return service.creer(request);
    }

    @PatchMapping("/{id}/prendre")
    @PreAuthorize("hasRole('ADMIN')")
    public ReclamationDtos.Vue prendre(@PathVariable Long id) {
        return service.prendreEnCharge(id);
    }

    @PatchMapping("/{id}/resoudre")
    @PreAuthorize("hasRole('ADMIN')")
    public ReclamationDtos.Vue resoudre(@PathVariable Long id, @Valid @RequestBody ReclamationDtos.Reponse request) {
        return service.cloturer(id, request.reponse(), true);
    }

    @PatchMapping("/{id}/rejeter")
    @PreAuthorize("hasRole('ADMIN')")
    public ReclamationDtos.Vue rejeter(@PathVariable Long id, @Valid @RequestBody ReclamationDtos.Reponse request) {
        return service.cloturer(id, request.reponse(), false);
    }

    @PatchMapping("/{id}/rouvrir")
    @PreAuthorize("hasRole('ADMIN')")
    public ReclamationDtos.Vue rouvrir(@PathVariable Long id) {
        return service.rouvrir(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
