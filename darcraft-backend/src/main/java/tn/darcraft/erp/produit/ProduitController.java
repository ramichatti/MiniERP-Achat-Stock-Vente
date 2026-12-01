package tn.darcraft.erp.produit;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.produit.dto.ProduitRequest;
import tn.darcraft.erp.produit.dto.ProduitResponse;

import java.util.List;

/** Catalogue produits : consultation pour tous, gestion réservée à l'administrateur. */
@RestController
@RequestMapping("/api/produits")
@RequiredArgsConstructor
public class ProduitController {

    private final ProduitService service;

    @GetMapping
    public PageResponse<ProduitResponse> rechercher(@RequestParam(required = false) String q,
                                                    @RequestParam(required = false) Long categorieId,
                                                    @RequestParam(required = false) Boolean actif,
                                                    @RequestParam(required = false) Boolean enRupture,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "10") int size,
                                                    @RequestParam(defaultValue = "designation") String tri,
                                                    @RequestParam(defaultValue = "asc") String sens) {
        return service.rechercher(q, categorieId, actif, enRupture, page, size, tri, sens);
    }

    @GetMapping("/selection")
    public List<ProduitResponse> selection() {
        return service.selection();
    }

    @GetMapping("/{id}")
    public ProduitResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ProduitResponse creer(@Valid @RequestBody ProduitRequest request) {
        return service.creer(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProduitResponse modifier(@PathVariable Long id, @Valid @RequestBody ProduitRequest request) {
        return service.modifier(id, request);
    }

    @PatchMapping("/{id}/actif")
    @PreAuthorize("hasRole('ADMIN')")
    public ProduitResponse basculerActif(@PathVariable Long id) {
        return service.basculerActif(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
