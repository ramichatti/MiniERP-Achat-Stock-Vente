package tn.darcraft.erp.photo;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.util.concurrent.TimeUnit;

/** Photos de profil : GET /api/photos/{id} (utilisateurs connectés), POST et DELETE /api/photos/moi (sa propre photo). */
@RestController
@RequestMapping("/api/photos")
@RequiredArgsConstructor
public class PhotoController {

    private final PhotoService service;

    @GetMapping("/{utilisateurId}")
    public ResponseEntity<byte[]> lire(@PathVariable Long utilisateurId) {
        PhotoUtilisateur p = service.lire(utilisateurId);
        // L'URL change avec la version de la photo (?v=…) : cache long côté navigateur
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(p.getType()))
                .cacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePrivate())
                .body(p.getDonnees());
    }

    @PostMapping(path = "/moi", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UtilisateurResponse changer(@RequestParam("fichier") MultipartFile fichier) {
        return service.changer(fichier);
    }

    @DeleteMapping("/moi")
    public UtilisateurResponse supprimer() {
        return service.supprimer();
    }
}
