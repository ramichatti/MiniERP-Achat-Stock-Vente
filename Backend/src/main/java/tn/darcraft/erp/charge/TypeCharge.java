package tn.darcraft.erp.charge;

import lombok.Getter;

/** Charges de la boutique saisies par l'administrateur (les salaires sont calculés à partir des ventes). */
@Getter
public enum TypeCharge {
    ELECTRICITE("Électricité"),
    INTERNET("Internet"),
    EAU("Eau"),
    AUTRE("Autre");

    private final String libelle;

    TypeCharge(String libelle) {
        this.libelle = libelle;
    }
}
