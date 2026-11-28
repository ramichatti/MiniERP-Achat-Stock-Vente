package tn.darcraft.erp.stock;

import lombok.Getter;

/**
 * Le stock ne bouge que de deux façons :
 * un achat le fait monter (+), une vente le fait descendre (−).
 */
@Getter
public enum TypeMouvement {
    ENTREE_ACHAT(1, "Entrée achat"),
    SORTIE_VENTE(-1, "Sortie vente");

    /** +1 pour une entrée, -1 pour une sortie. */
    private final int sens;
    private final String libelle;

    TypeMouvement(int sens, String libelle) {
        this.sens = sens;
        this.libelle = libelle;
    }
}
