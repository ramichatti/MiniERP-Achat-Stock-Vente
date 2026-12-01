package tn.darcraft.erp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.application.ApplicationService;
import tn.darcraft.erp.application.ParametreApplication;

import java.math.BigDecimal;

/**
 * Paramètres de la boutique utilisés par le frontend (en-tête des factures imprimées, timbre fiscal).
 * Nom, description, matricule fiscal, email et téléphone viennent des « Paramètres de l'application »
 * modifiables par l'administrateur.
 */
@RestController
@RequestMapping("/api/parametres")
public class ParametresController {

    /** Coordonnées de la boutique imprimées sur les factures. */
    public record SocieteResponse(String nom, String description, String matriculeFiscal, String email,
                                  String telephone) {
    }

    public record ParametresResponse(SocieteResponse societe, BigDecimal timbreFiscal) {
    }

    private final ApplicationService applicationService;
    private final BigDecimal timbreFiscal;

    public ParametresController(ApplicationService applicationService,
                                @Value("${darcraft.vente.timbre-fiscal:0}") BigDecimal timbreFiscal) {
        this.applicationService = applicationService;
        this.timbreFiscal = timbreFiscal;
    }

    @GetMapping
    public ParametresResponse parametres() {
        ParametreApplication app = applicationService.parametres();
        return new ParametresResponse(new SocieteResponse(app.getNom(), app.getSlogan(), app.getMatriculeFiscal(),
                app.getEmail(), app.getTelephone()), timbreFiscal);
    }
}
