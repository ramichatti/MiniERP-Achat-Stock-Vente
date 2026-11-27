package tn.darcraft.erp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.application.ApplicationService;
import tn.darcraft.erp.application.ParametreApplication;

import java.math.BigDecimal;

/**
 * Paramètres de la boutique utilisés par le frontend (en-tête de facture, timbre fiscal).
 * Le nom et le slogan viennent des « Paramètres de l'application » modifiables par l'administrateur.
 */
@RestController
@RequestMapping("/api/parametres")
public class ParametresController {

    public record ParametresResponse(SocieteProperties societe, BigDecimal timbreFiscal) {
    }

    private final SocieteProperties societe;
    private final ApplicationService applicationService;
    private final BigDecimal timbreFiscal;

    public ParametresController(SocieteProperties societe, ApplicationService applicationService,
                                @Value("${darcraft.vente.timbre-fiscal:0}") BigDecimal timbreFiscal) {
        this.societe = societe;
        this.applicationService = applicationService;
        this.timbreFiscal = timbreFiscal;
    }

    @GetMapping
    public ParametresResponse parametres() {
        ParametreApplication app = applicationService.parametres();
        SocieteProperties s = new SocieteProperties(app.getNom(), app.getSlogan(), societe.adresse(), societe.ville(),
                societe.telephone(), societe.email(), societe.matriculeFiscal(), societe.registreCommerce());
        return new ParametresResponse(s, timbreFiscal);
    }
}
