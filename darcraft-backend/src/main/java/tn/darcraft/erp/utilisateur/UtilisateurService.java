package tn.darcraft.erp.utilisateur;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.utilisateur.dto.ChangePasswordRequest;
import tn.darcraft.erp.utilisateur.dto.CommissionRequest;
import tn.darcraft.erp.utilisateur.dto.ResetPasswordRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurRequest;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class UtilisateurService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;

    @Transactional(readOnly = true)
    public List<UtilisateurResponse> lister() {
        return repository.findAllByOrderByNomAscPrenomAsc().stream().map(UtilisateurResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse trouver(Long id) {
        return UtilisateurResponse.from(get(id));
    }

    public UtilisateurResponse creer(UtilisateurRequest request) {
        if (request.password() == null || request.password().isBlank()) {
            throw new BusinessException("Le mot de passe est obligatoire à la création");
        }
        verifierUnicite(request, null);
        Utilisateur utilisateur = new Utilisateur();
        appliquer(utilisateur, request);
        utilisateur.setActif(request.actif() == null || request.actif());
        utilisateur.setPassword(passwordEncoder.encode(request.password()));
        return UtilisateurResponse.from(repository.save(utilisateur));
    }

    public UtilisateurResponse modifier(Long id, UtilisateurRequest request) {
        Utilisateur utilisateur = get(id);
        verifierUnicite(request, id);
        boolean actif = request.actif() == null ? utilisateur.isActif() : request.actif();

        Utilisateur moi = currentUserService.get();
        if (utilisateur.getId().equals(moi.getId()) && (request.role() != Role.ADMIN || !actif)) {
            throw new BusinessException("Vous ne pouvez pas retirer vos propres droits administrateur ni désactiver votre compte");
        }
        if (utilisateur.getRole() == Role.ADMIN && utilisateur.isActif() && (request.role() != Role.ADMIN || !actif)) {
            verifierQuIlResteUnAdmin();
        }
        appliquer(utilisateur, request);
        utilisateur.setActif(actif);
        if (request.password() != null && !request.password().isBlank()) {
            utilisateur.setPassword(passwordEncoder.encode(request.password()));
        }
        return UtilisateurResponse.from(utilisateur);
    }

    /** Taux de commission (%) de l'utilisateur, fixé par l'administrateur. */
    public UtilisateurResponse changerCommission(Long id, CommissionRequest request) {
        Utilisateur utilisateur = get(id);
        utilisateur.setTauxCommission(request.tauxCommission().setScale(2, RoundingMode.HALF_UP));
        return UtilisateurResponse.from(utilisateur);
    }

    /** Affiche ou masque la commission et le montant dans la barre du haut de l'utilisateur. */
    public void changerAffichageCommission(Long id, boolean afficher) {
        get(id).setAfficherCommission(afficher);
    }

    public UtilisateurResponse basculerActif(Long id) {
        Utilisateur utilisateur = get(id);
        if (utilisateur.getId().equals(currentUserService.get().getId())) {
            throw new BusinessException("Vous ne pouvez pas désactiver votre propre compte");
        }
        if (utilisateur.isActif() && utilisateur.getRole() == Role.ADMIN) {
            verifierQuIlResteUnAdmin();
        }
        utilisateur.setActif(!utilisateur.isActif());
        return UtilisateurResponse.from(utilisateur);
    }

    public void reinitialiserMotDePasse(Long id, ResetPasswordRequest request) {
        Utilisateur utilisateur = get(id);
        utilisateur.setPassword(passwordEncoder.encode(request.nouveauMotDePasse()));
    }

    public void supprimer(Long id) {
        Utilisateur utilisateur = get(id);
        if (utilisateur.getId().equals(currentUserService.get().getId())) {
            throw new BusinessException("Vous ne pouvez pas supprimer votre propre compte");
        }
        if (utilisateur.isActif() && utilisateur.getRole() == Role.ADMIN) {
            verifierQuIlResteUnAdmin();
        }
        try {
            repository.delete(utilisateur);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException("Cet utilisateur a déjà enregistré des opérations (ventes, achats, mouvements). "
                    + "Désactivez son compte plutôt que de le supprimer.");
        }
    }

    public void changerMonMotDePasse(ChangePasswordRequest request) {
        Utilisateur moi = currentUserService.get();
        if (!passwordEncoder.matches(request.ancienMotDePasse(), moi.getPassword())) {
            throw new BusinessException("L'ancien mot de passe est incorrect");
        }
        moi.setPassword(passwordEncoder.encode(request.nouveauMotDePasse()));
    }

    private Utilisateur get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Utilisateur", id));
    }

    private void appliquer(Utilisateur u, UtilisateurRequest r) {
        u.setNom(r.nom().trim());
        u.setPrenom(r.prenom().trim());
        u.setUsername(r.username().trim().toLowerCase());
        u.setEmail(r.email().trim().toLowerCase());
        u.setTelephone(r.telephone());
        u.setRole(r.role());
    }

    private void verifierUnicite(UtilisateurRequest r, Long id) {
        String username = r.username().trim();
        String email = r.email().trim();
        boolean usernamePris = id == null
                ? repository.existsByUsernameIgnoreCase(username)
                : repository.existsByUsernameIgnoreCaseAndIdNot(username, id);
        if (usernamePris) {
            throw new BusinessException("Le nom d'utilisateur « {0} » est déjà utilisé", username);
        }
        boolean emailPris = id == null
                ? repository.existsByEmailIgnoreCase(email)
                : repository.existsByEmailIgnoreCaseAndIdNot(email, id);
        if (emailPris) {
            throw new BusinessException("L'email « {0} » est déjà utilisé", email);
        }
    }

    private void verifierQuIlResteUnAdmin() {
        if (repository.countByRoleAndActifTrue(Role.ADMIN) <= 1) {
            throw new BusinessException("Opération impossible : il doit rester au moins un administrateur actif");
        }
    }
}
