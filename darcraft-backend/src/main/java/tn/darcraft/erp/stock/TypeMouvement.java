package tn.darcraft.erp.stock;

/** Nature d'un mouvement de stock. Le sens (+1 / -1) indique une entrée ou une sortie. */
public enum TypeMouvement {

    STOCK_INITIAL(1, "Stock initial"),
    ENTREE_ACHAT(1, "Entrée achat"),
    ANNULATION_ACHAT(-1, "Suppression d'achat"),
    SORTIE_VENTE(-1, "Sortie vente"),
    RETOUR_VENTE(1, "Retour en stock (vente supprimée)"),
    AJUSTEMENT_POSITIF(1, "Ajustement inventaire (+)"),
    AJUSTEMENT_NEGATIF(-1, "Ajustement inventaire (-)");

    private final int sens;
    private final String libelle;

    TypeMouvement(int sens, String libelle) {
        this.sens = sens;
        this.libelle = libelle;
    }

    public int getSens() {
        return sens;
    }

    public String getLibelle() {
        return libelle;
    }
}
