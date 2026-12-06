package tn.darcraft.erp.security;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.darcraft.erp.security.dto.ConfirmationRequest;
import tn.darcraft.erp.security.dto.ConfirmationResponse;
import tn.darcraft.erp.security.dto.LoginRequest;
import tn.darcraft.erp.security.dto.LoginResponse;
import tn.darcraft.erp.security.dto.MotDePasseOublieRequest;
import tn.darcraft.erp.security.dto.MotDePasseOublieResponse;
import tn.darcraft.erp.security.dto.ReinitialisationRequest;
import tn.darcraft.erp.security.dto.VerificationCodeRequest;
import tn.darcraft.erp.utilisateur.UtilisateurService;
import tn.darcraft.erp.utilisateur.dto.ChangePasswordRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

/** Authentification : connexion, profil courant, changement de mot de passe, confirmation de l'administrateur. */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UtilisateurService utilisateurService;
    private final ConfirmationService confirmationService;
    private final MotDePasseOublieService motDePasseOublieService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Mot de passe oublié, étape 1 : envoie un code à 6 chiffres par email et indique l'adresse (masquée). */
    @PostMapping("/mot-de-passe-oublie")
    public MotDePasseOublieResponse motDePasseOublie(@Valid @RequestBody MotDePasseOublieRequest request) {
        return new MotDePasseOublieResponse(motDePasseOublieService.demander(request.identifiant()));
    }

    /** Étape 2 : vérifie le code reçu par email. */
    @PostMapping("/verifier-code")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verifierCode(@Valid @RequestBody VerificationCodeRequest request) {
        motDePasseOublieService.verifier(request.identifiant(), request.code());
    }

    /** Étape 3 : nouveau mot de passe (code vérifié à nouveau, puis effacé). */
    @PostMapping("/reinitialiser-mot-de-passe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reinitialiserMotDePasse(@Valid @RequestBody ReinitialisationRequest request) {
        motDePasseOublieService.reinitialiser(request.identifiant(), request.code(), request.nouveauMotDePasse());
    }

    @GetMapping("/me")
    public UtilisateurResponse moi() {
        return authService.moi();
    }

    /**
     * L'administrateur saisit à nouveau son mot de passe avant les pages Utilisateurs et
     * Paramètres de l'application : il reçoit un jeton de confirmation de courte durée.
     */
    @PostMapping("/confirmation")
    @PreAuthorize("hasRole('ADMIN')")
    public ConfirmationResponse confirmer(@Valid @RequestBody ConfirmationRequest request) {
        return confirmationService.confirmer(request.motDePasse());
    }

    @PutMapping("/mot-de-passe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changerMotDePasse(@Valid @RequestBody ChangePasswordRequest request) {
        utilisateurService.changerMonMotDePasse(request);
    }
}
