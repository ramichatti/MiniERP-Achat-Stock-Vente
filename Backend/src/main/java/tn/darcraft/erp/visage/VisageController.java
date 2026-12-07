package tn.darcraft.erp.visage;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.security.dto.LoginResponse;

import java.util.List;

/** Face ID par caméra : /api/auth/visage (son propre visage) et /api/auth/visage/connexion (publique). */
@RestController
@RequestMapping("/api/auth/visage")
@RequiredArgsConstructor
public class VisageController {

    private final VisageService service;

    public record Enregistrement(List<List<Double>> signatures) {
    }

    /** Signatures de plusieurs images de la caméra (3 en général). */
    public record Connexion(List<List<Double>> signatures) {
    }

    @GetMapping
    public VisageService.Etat etat() {
        return service.etat();
    }

    @PutMapping
    public VisageService.Etat enregistrer(@RequestBody Enregistrement request) {
        return service.enregistrer(request.signatures());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer() {
        service.supprimer();
    }

    /** Confirmation d'identité de l'administrateur par Face ID (jeton de 15 minutes, comme le mot de passe). */
    @PostMapping("/confirmation")
    public tn.darcraft.erp.security.dto.ConfirmationResponse confirmer(@RequestBody Connexion request) {
        return service.confirmerIdentite(request.signatures());
    }

    /** Identifiants des comptes avec Face ID (badge « vérifié » : Utilisateurs, Tableau de bord, Charges). */
    @GetMapping("/utilisateurs")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public List<Long> utilisateursVerifies() {
        return service.utilisateursVerifies();
    }

    @PostMapping("/connexion")
    public LoginResponse connecter(@RequestBody Connexion request, HttpServletRequest http) {
        return service.connecter(request.signatures(), http.getRemoteAddr());
    }
}
