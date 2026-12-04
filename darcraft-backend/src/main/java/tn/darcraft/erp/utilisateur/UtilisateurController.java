package tn.darcraft.erp.utilisateur;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.utilisateur.dto.CommissionRequest;
import tn.darcraft.erp.utilisateur.dto.ResetPasswordRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.util.List;

/** Gestion des utilisateurs - réservée à l'administrateur. */
@RestController
@RequestMapping("/api/utilisateurs")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class UtilisateurController {

    private final UtilisateurService service;

    @GetMapping
    public List<UtilisateurResponse> lister() {
        return service.lister();
    }

    @GetMapping("/{id}")
    public UtilisateurResponse trouver(@PathVariable Long id) {
        return service.trouver(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UtilisateurResponse creer(@Valid @RequestBody UtilisateurRequest request) {
        return service.creer(request);
    }

    @PutMapping("/{id}")
    public UtilisateurResponse modifier(@PathVariable Long id, @Valid @RequestBody UtilisateurRequest request) {
        return service.modifier(id, request);
    }

    /** Taux de commission (%) : salaire = (prix de vente − prix vendeur) × taux. */
    @PatchMapping("/{id}/commission")
    public UtilisateurResponse changerCommission(@PathVariable Long id, @Valid @RequestBody CommissionRequest request) {
        return service.changerCommission(id, request);
    }

    @PatchMapping("/{id}/actif")
    public UtilisateurResponse basculerActif(@PathVariable Long id) {
        return service.basculerActif(id);
    }

    @PutMapping("/{id}/mot-de-passe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reinitialiserMotDePasse(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest request) {
        service.reinitialiserMotDePasse(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
