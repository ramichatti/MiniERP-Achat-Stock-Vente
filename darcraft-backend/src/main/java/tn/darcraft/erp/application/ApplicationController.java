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
import tn.darcraft.erp.application.dto.ApplicationRequest;
import tn.darcraft.erp.application.dto.ApplicationResponse;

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
    public ApplicationResponse modifier(@Valid @RequestBody ApplicationRequest request) {
        return service.modifier(request);
    }

    @PostMapping(path = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ApplicationResponse changerLogo(@RequestParam("fichier") MultipartFile fichier) {
        return service.changerLogo(fichier);
    }

    @DeleteMapping("/logo")
    @PreAuthorize("hasRole('ADMIN')")
    public ApplicationResponse supprimerLogo() {
        return service.supprimerLogo();
    }
}
