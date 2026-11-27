package tn.darcraft.erp.achat;

/**
 * Cycle de vie d'une commande fournisseur :
 * BROUILLON -> VALIDEE -> RECEPTIONNEE (entrée en stock) ; ANNULEE possible avant réception.
 */
public enum StatutCommandeAchat {
    BROUILLON,
    VALIDEE,
    RECEPTIONNEE,
    ANNULEE
}
