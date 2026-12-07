package tn.darcraft.erp.powerbi;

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
import tn.darcraft.erp.powerbi.dto.RapportPowerBiRequest;
import tn.darcraft.erp.powerbi.dto.RapportPowerBiResponse;
import tn.darcraft.erp.security.ConfirmationAdmin;

import java.util.List;
import java.util.Map;

/** Tableaux de bord Power BI (menu Power BI et Administration > Gestion Power BI) : administrateur seulement. */
@RestController
@RequestMapping("/api/powerbi")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class RapportPowerBiController {

    private final RapportPowerBiService service;

    /** Tableaux actifs du menu Power BI (sans confirmation du mot de passe). */
    @GetMapping("/menu")
    public List<RapportPowerBiResponse> menu() {
        return service.lister(true);
    }

    /** Tous les tableaux : page Administration › Power BI (mot de passe confirmé). */
    @ConfirmationAdmin
    @GetMapping
    public List<RapportPowerBiResponse> lister() {
        return service.lister(false);
    }

    @GetMapping("/{id}")
    public RapportPowerBiResponse lire(@PathVariable Long id) {
        return service.lire(id);
    }

    @ConfirmationAdmin
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RapportPowerBiResponse creer(@Valid @RequestBody RapportPowerBiRequest request) {
        return service.creer(request);
    }

    @ConfirmationAdmin
    @PutMapping("/{id}")
    public RapportPowerBiResponse modifier(@PathVariable Long id, @Valid @RequestBody RapportPowerBiRequest request) {
        return service.modifier(id, request);
    }

    /** Corps : { "actif": true | false }. */
    @ConfirmationAdmin
    @PatchMapping("/{id}/actif")
    public RapportPowerBiResponse activer(@PathVariable Long id, @RequestBody Map<String, Boolean> corps) {
        return service.activer(id, Boolean.TRUE.equals(corps.get("actif")));
    }

    @ConfirmationAdmin
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
