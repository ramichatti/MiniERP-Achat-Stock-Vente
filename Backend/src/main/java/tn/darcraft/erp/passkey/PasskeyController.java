package tn.darcraft.erp.passkey;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.passkey.dto.PasskeyDtos;
import tn.darcraft.erp.security.dto.LoginResponse;

import java.util.List;

/**
 * Connexion par Face ID (passkeys WebAuthn).
 * Appareils de l'utilisateur connecté : /api/auth/passkeys ; connexion (publique) : /api/auth/passkeys/connexion.
 */
@RestController
@RequestMapping("/api/auth/passkeys")
@RequiredArgsConstructor
public class PasskeyController {

    private final PasskeyService service;

    @GetMapping
    public List<PasskeyDtos.Appareil> mesAppareils() {
        return service.mesAppareils();
    }

    @PostMapping("/inscription/options")
    public PasskeyDtos.OptionsInscription optionsInscription() {
        return service.optionsInscription();
    }

    @PostMapping("/inscription")
    @ResponseStatus(HttpStatus.CREATED)
    public PasskeyDtos.Appareil inscrire(@Valid @RequestBody PasskeyDtos.Inscription request) {
        return service.inscrire(request.nom(), request.reponse());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }

    @PostMapping("/connexion/options")
    public PasskeyDtos.OptionsConnexion optionsConnexion() {
        return service.optionsConnexion();
    }

    @PostMapping("/connexion")
    public LoginResponse connecter(@Valid @RequestBody PasskeyDtos.Connexion request) {
        return service.connecter(request.requete(), request.reponse());
    }
}
