package tn.darcraft.erp.application.dto;

/** Compte d'envoi des emails (réservé à l'administrateur) : le mot de passe n'est jamais renvoyé. */
public record EmailEnvoiResponse(String adresse, boolean motDePasseDefini, boolean configure) {
}
