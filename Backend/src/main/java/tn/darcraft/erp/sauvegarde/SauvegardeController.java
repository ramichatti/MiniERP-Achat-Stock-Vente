package tn.darcraft.erp.sauvegarde;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.security.ConfirmationAdmin;

import java.nio.file.Path;
import java.util.List;

/** Sauvegardes de la base (Paramètres de l'application > Données) : administrateur, mot de passe confirmé. */
@RestController
@RequestMapping("/api/sauvegardes")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class SauvegardeController {

    private final SauvegardeService service;

    @GetMapping
    public List<SauvegardeResponse> lister() {
        return service.lister();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @ConfirmationAdmin
    public SauvegardeResponse creer() {
        return service.creer();
    }

    @GetMapping("/{nom}")
    @ConfirmationAdmin
    public ResponseEntity<Resource> telecharger(@PathVariable String nom) {
        Path f = service.fichier(nom);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/sql"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nom).build().toString())
                .body(new FileSystemResource(f));
    }

    @DeleteMapping("/{nom}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @ConfirmationAdmin
    public void supprimer(@PathVariable String nom) {
        service.supprimer(nom);
    }
}
