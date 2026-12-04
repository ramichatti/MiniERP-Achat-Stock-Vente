package tn.darcraft.erp.stock;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.format.annotation.DateTimeFormat;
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
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.stock.dto.CasseRequest;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.stock.dto.StockResumeResponse;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
public class StockController {

    private final StockService service;

    /** Journal des écritures de stock : réservé à l'administrateur. */
    @GetMapping("/mouvements")
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<MouvementStockResponse> mouvements(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long produitId,
            @RequestParam(required = false) TypeMouvement type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate du,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate au,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return service.rechercher(q, produitId, type, du, au, page, size);
    }

    /** Article cassé en magasin : sortie de stock (administrateur). */
    @PostMapping("/casses")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public MouvementStockResponse declarerCasse(@Valid @RequestBody CasseRequest request) {
        return service.declarerCasse(request);
    }

    /** Annule une casse déclarée par erreur : l'article revient en stock (administrateur). */
    @DeleteMapping("/casses/{mouvementId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void annulerCasse(@PathVariable Long mouvementId) {
        service.annulerCasse(mouvementId);
    }

    @GetMapping("/resume")
    public StockResumeResponse resume() {
        return service.resume();
    }

    @GetMapping("/alertes")
    public List<ProduitResponse> alertes() {
        return service.alertes();
    }
}
