package tn.darcraft.erp.application.dto;

/**
 * Alertes par email à l'administrateur.
 * destinataires : saisis (vide = adresse d'envoi) ; destinatairesEffectifs : ceux qui reçoivent vraiment les emails.
 */
public record AlertesResponse(String destinataires, String[] destinatairesEffectifs, boolean casse, boolean aCommander,
                              boolean emailConfigure) {
}
