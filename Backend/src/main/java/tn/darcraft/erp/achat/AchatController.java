package tn.darcraft.erp.achat;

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
import tn.darcraft.erp.achat.dto.CommandeAchatRequest;
import tn.darcraft.erp.achat.dto.CommandeAchatResponse;
import tn.darcraft.erp.common.PageResponse;

import java.time.LocalDate;

/** Factures d'achat : consultation pour tous ; saisie (réception immédiate) et suppression réservées à l'administrateur. */
@RestController
@RequestMapping("/api/achats")
@RequiredArgsConstructor
public class AchatController {

    private final AchatService service;

    @GetMapping
    public PageResponse<CommandeAchatResponse> rechercher(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long fournisseurId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate du,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate au,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.rechercher(q, fournisseurId, du, au, page, size);
    }

    @GetMapping("/{id}")
    public CommandeAchatResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public CommandeAchatResponse creer(@Valid @RequestBody CommandeAchatRequest request) {
        return service.creer(request);
    }

    /** Supprime l'achat et retire ses articles du stock (correction d'erreur). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimer(@PathVariable Long id, @RequestParam(required = false) String motif) {
        service.supprimer(id, motif);
    }
}
