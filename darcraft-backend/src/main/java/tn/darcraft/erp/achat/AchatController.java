package tn.darcraft.erp.achat;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.achat.dto.CommandeAchatRequest;
import tn.darcraft.erp.achat.dto.CommandeAchatResponse;
import tn.darcraft.erp.common.PageResponse;

/**
 * Commandes fournisseurs. Préparation et réception : tous les utilisateurs.
 * Validation, annulation et suppression : administrateur.
 */
@RestController
@RequestMapping("/api/achats")
@RequiredArgsConstructor
public class AchatController {

    private final AchatService service;

    @GetMapping
    public PageResponse<CommandeAchatResponse> rechercher(@RequestParam(required = false) String q,
                                                          @RequestParam(required = false) StatutCommandeAchat statut,
                                                          @RequestParam(required = false) Long fournisseurId,
                                                          @RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "10") int size) {
        return service.rechercher(q, statut, fournisseurId, page, size);
    }

    @GetMapping("/{id}")
    public CommandeAchatResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CommandeAchatResponse creer(@Valid @RequestBody CommandeAchatRequest request) {
        return service.creer(request);
    }

    @PutMapping("/{id}")
    public CommandeAchatResponse modifier(@PathVariable Long id, @Valid @RequestBody CommandeAchatRequest request) {
        return service.modifier(id, request);
    }

    @PostMapping("/{id}/valider")
    @PreAuthorize("hasRole('ADMIN')")
    public CommandeAchatResponse valider(@PathVariable Long id) {
        return service.valider(id);
    }

    @PostMapping("/{id}/receptionner")
    public CommandeAchatResponse receptionner(@PathVariable Long id) {
        return service.receptionner(id);
    }

    @PostMapping("/{id}/annuler")
    @PreAuthorize("hasRole('ADMIN')")
    public CommandeAchatResponse annuler(@PathVariable Long id) {
        return service.annuler(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
