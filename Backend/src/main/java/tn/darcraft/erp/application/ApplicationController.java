package tn.darcraft.erp.application;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import tn.darcraft.erp.application.dto.AlertesRequest;
import tn.darcraft.erp.application.dto.AlertesResponse;
import tn.darcraft.erp.application.dto.ApplicationRequest;
import tn.darcraft.erp.application.dto.ApplicationResponse;
import tn.darcraft.erp.application.dto.EmailEnvoiRequest;
import tn.darcraft.erp.application.dto.EmailEnvoiResponse;
import tn.darcraft.erp.common.i18n.Messages;
import tn.darcraft.erp.security.ConfirmationAdmin;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.util.HtmlUtils;

import java.util.concurrent.TimeUnit;

/**
 * Identité de l'application. Lecture publique du nom, de la description et du logo (page de connexion) ;
 * modification réservée à l'administrateur. Les coordonnées (MF, email, téléphone) ne sont lues
 * que par les utilisateurs connectés, via /api/parametres.
 */
@RestController
@RequestMapping("/api/application")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService service;
    private final EmailService emailService;
    private final AlertesAdminService alertesAdminService;

    @GetMapping
    public ApplicationResponse lire() {
        return service.lire();
    }

    @GetMapping("/logo")
    public ResponseEntity<byte[]> logo() {
        ParametreApplication p = service.logo();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(p.getLogoType()))
                .cacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePublic())
                .body(p.getLogo());
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public ApplicationResponse modifier(@Valid @RequestBody ApplicationRequest request) {
        return service.modifier(request);
    }

    /** Modules désactivés : { "modulesInactifs": ["ACHATS", "CHARGES"] }. */
    @PutMapping("/modules")
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public ApplicationResponse changerModules(@RequestBody ModulesRequest request) {
        return service.changerModules(request.modulesInactifs());
    }

    public record ModulesRequest(java.util.List<String> modulesInactifs) {
    }

    @PostMapping(path = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public ApplicationResponse changerLogo(@RequestParam("fichier") MultipartFile fichier) {
        return service.changerLogo(fichier);
    }

    @DeleteMapping("/logo")
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public ApplicationResponse supprimerLogo() {
        return service.supprimerLogo();
    }

    /** Compte d'envoi des emails (code « mot de passe oublié ») : adresse, mot de passe défini ou non. */
    @GetMapping("/email")
    @PreAuthorize("hasRole('ADMIN')")
    public EmailEnvoiResponse email() {
        return emailService.lire();
    }

    @PutMapping("/email")
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public EmailEnvoiResponse modifierEmail(@Valid @RequestBody EmailEnvoiRequest request) {
        return emailService.modifier(request);
    }

    /** Affiche le mot de passe d'application enregistré (mot de passe administrateur redemandé à chaque fois). */
    @GetMapping("/email/mot-de-passe")
    @PreAuthorize("hasRole('ADMIN')")
    @ConfirmationAdmin
    public java.util.Map<String, String> motDePasseEmail() {
        return java.util.Map.of("motDePasse", emailService.motDePasseEnClair());
    }

    /** Envoie un email de test à l'adresse d'envoi elle-même. */
    @PostMapping("/email/test")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void testerEmail() {
        EmailEnvoiResponse e = emailService.lire();
        String nom = service.lire().nom();
        emailService.envoyer(e.adresse(), Messages.traduire("{0} : email de test", nom),
                "<div style=\"font-family:Segoe UI,Arial,sans-serif;font-size:14px\"><p>"
                        + HtmlUtils.htmlEscape(Messages.traduire("L'envoi des emails de {0} fonctionne.", nom))
                        + "</p></div>");
    }

    /** Alertes par email à l'administrateur (casse déclarée, article à commander). */
    @GetMapping("/alertes")
    @PreAuthorize("hasRole('ADMIN')")
    public AlertesResponse alertes() {
        return alertesAdminService.lire();
    }

    @PutMapping("/alertes")
    @PreAuthorize("hasRole('ADMIN')")
    public AlertesResponse modifierAlertes(@Valid @RequestBody AlertesRequest request) {
        return alertesAdminService.modifier(request);
    }

    /** Envoie maintenant la liste « À commander » aux destinataires des alertes. */
    @PostMapping("/alertes/a-commander")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void envoyerACommander() {
        alertesAdminService.envoyerACommanderMaintenant();
    }
}
