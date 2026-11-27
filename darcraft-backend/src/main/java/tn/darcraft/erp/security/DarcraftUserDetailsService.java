package tn.darcraft.erp.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;

/** Charge les utilisateurs depuis MySQL pour l'authentification (login). */
@Service
@RequiredArgsConstructor
public class DarcraftUserDetailsService implements UserDetailsService {

    private final UtilisateurRepository repository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Utilisateur u = repository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable : " + username));
        return User.withUsername(u.getUsername())
                .password(u.getPassword())
                .roles(u.getRole().name())
                .disabled(!u.isActif())
                .build();
    }
}
