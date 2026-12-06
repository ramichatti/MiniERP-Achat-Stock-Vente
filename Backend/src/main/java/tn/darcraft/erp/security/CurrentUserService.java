package tn.darcraft.erp.security;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;

/** Accès à l'utilisateur connecté (à partir du jeton JWT). */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UtilisateurRepository repository;

    public Utilisateur get() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Session expirée, veuillez vous reconnecter");
        }
        return repository.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Utilisateur connecté introuvable"));
    }
}
