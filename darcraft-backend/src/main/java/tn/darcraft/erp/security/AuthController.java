package tn.darcraft.erp.security;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.security.dto.LoginRequest;
import tn.darcraft.erp.security.dto.LoginResponse;
import tn.darcraft.erp.utilisateur.UtilisateurService;
import tn.darcraft.erp.utilisateur.dto.ChangePasswordRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

/** Authentification : connexion, profil courant, changement de mot de passe. */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UtilisateurService utilisateurService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UtilisateurResponse moi() {
        return authService.moi();
    }

    @PutMapping("/mot-de-passe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changerMotDePasse(@Valid @RequestBody ChangePasswordRequest request) {
        utilisateurService.changerMonMotDePasse(request);
    }
}
