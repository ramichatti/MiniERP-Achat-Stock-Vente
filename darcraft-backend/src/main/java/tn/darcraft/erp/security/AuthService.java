package tn.darcraft.erp.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.security.dto.LoginRequest;
import tn.darcraft.erp.security.dto.LoginResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UtilisateurRepository repository;
    private final TokenService tokenService;
    private final CurrentUserService currentUserService;

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String username = request.username().trim();
        authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(username, request.password()));
        Utilisateur utilisateur = repository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new NotFoundException("Utilisateur introuvable"));
        utilisateur.setDerniereConnexion(LocalDateTime.now());
        TokenService.Jeton jeton = tokenService.generer(utilisateur);
        return new LoginResponse(jeton.valeur(), jeton.expiration(), UtilisateurResponse.from(utilisateur));
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse moi() {
        return UtilisateurResponse.from(currentUserService.get());
    }
}
