package tn.darcraft.erp.vente;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.vente.dto.VenteRequest;
import tn.darcraft.erp.vente.dto.VenteResponse;

import java.time.LocalDate;

/** Ventes au comptoir : création pour tous (validation immédiate) ; suppression réservée à l'administrateur. */
@RestController
@RequestMapping("/api/ventes")
@RequiredArgsConstructor
public class VenteController {

    private final VenteService service;

    @GetMapping
    public PageResponse<VenteResponse> rechercher(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate du,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate au,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.rechercher(q, du, au, page, size);
    }

    @GetMapping("/{id}")
    public VenteResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VenteResponse creer(@Valid @RequestBody VenteRequest request) {
        return service.creer(request);
    }

    /** Supprime la vente et remet ses articles en stock (correction d'erreur). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimer(@PathVariable Long id, @RequestParam(required = false) String motif) {
        service.supprimer(id, motif);
    }
}
