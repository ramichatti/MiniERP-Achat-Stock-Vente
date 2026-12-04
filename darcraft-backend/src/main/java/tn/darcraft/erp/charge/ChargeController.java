package tn.darcraft.erp.charge;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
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
import tn.darcraft.erp.charge.dto.ChargeRequest;
import tn.darcraft.erp.charge.dto.ChargeResponse;
import tn.darcraft.erp.charge.dto.ChargesMoisResponse;

import java.time.YearMonth;

/** Charges de la boutique (salaires des vendeurs, électricité, internet, eau) : administrateur seulement. */
@RestController
@RequestMapping("/api/charges")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ChargeController {

    private final ChargeService service;

    /** ?mois=2026-12 (par défaut : le mois en cours). */
    @GetMapping
    public ChargesMoisResponse mois(@RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth mois) {
        return service.mois(mois == null ? YearMonth.now() : mois);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChargeResponse creer(@Valid @RequestBody ChargeRequest request) {
        return service.creer(request);
    }

    @PutMapping("/{id}")
    public ChargeResponse modifier(@PathVariable Long id, @Valid @RequestBody ChargeRequest request) {
        return service.modifier(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }
}
