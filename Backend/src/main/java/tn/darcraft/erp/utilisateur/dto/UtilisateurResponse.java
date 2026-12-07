package tn.darcraft.erp.utilisateur.dto;

import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record UtilisateurResponse(
        Long id,
        String nom,
        String prenom,
        String nomComplet,
        String username,
        String email,
        String telephone,
        Role role,
        boolean actif,
        LocalDateTime derniereConnexion,
        LocalDateTime createdAt,
        /* Taux de commission (%) : salaire = (prix de vente − prix vendeur) × taux. */
        BigDecimal tauxCommission,
        /* Version de la photo de profil, null = avatar par défaut. */
        Long photoVersion) {

    public static UtilisateurResponse from(Utilisateur u) {
        return new UtilisateurResponse(u.getId(), u.getNom(), u.getPrenom(), u.getNomComplet(), u.getUsername(),
                u.getEmail(), u.getTelephone(), u.getRole(), u.isActif(), u.getDerniereConnexion(), u.getCreatedAt(),
                u.getTauxCommission(), u.getPhotoVersion());
    }
}
