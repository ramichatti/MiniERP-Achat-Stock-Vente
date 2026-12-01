package tn.darcraft.erp.produit;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.produit.dto.CategorieRequest;
import tn.darcraft.erp.produit.dto.CategorieResponse;
import tn.darcraft.erp.produit.dto.SousCategorieRequest;
import tn.darcraft.erp.produit.dto.SousCategorieResponse;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategorieController {

    private final CategorieService service;

    @GetMapping
    public List<CategorieResponse> lister() {
        return service.lister();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public CategorieResponse creer(@Valid @RequestBody CategorieRequest request) {
        return service.creer(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public CategorieResponse modifier(@PathVariable Long id, @Valid @RequestBody CategorieRequest request) {
        return service.modifier(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }

    // ---------------------------------------------------------------- Sous-catégories

    @PostMapping("/sous-categories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public SousCategorieResponse creerSousCategorie(@Valid @RequestBody SousCategorieRequest request) {
        return service.creerSousCategorie(request);
    }

    @PutMapping("/sous-categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public SousCategorieResponse modifierSousCategorie(@PathVariable Long id, @Valid @RequestBody SousCategorieRequest request) {
        return service.modifierSousCategorie(id, request);
    }

    @DeleteMapping("/sous-categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void supprimerSousCategorie(@PathVariable Long id) {
        service.supprimerSousCategorie(id);
    }
}
