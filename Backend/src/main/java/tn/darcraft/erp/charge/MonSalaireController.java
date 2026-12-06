package tn.darcraft.erp.charge;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.charge.dto.SalaireResponse;

import java.time.YearMonth;

/** Commission et montant gagné par l'utilisateur connecté (barre du haut) : tout utilisateur connecté. */
@RestController
@RequestMapping("/api/mon-salaire")
@RequiredArgsConstructor
public class MonSalaireController {

    private final ChargeService service;

    /** ?mois=2026-12 (par défaut : le mois en cours). 204 sans contenu si l'administrateur a masqué ces chiffres. */
    @GetMapping
    public ResponseEntity<SalaireResponse> monSalaire(
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth mois) {
        SalaireResponse s = service.monSalaire(mois == null ? YearMonth.now() : mois);
        return s == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(s);
    }
}
