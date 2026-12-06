package tn.darcraft.erp.common;

/** Petits utilitaires de manipulation de texte. */
public final class Textes {

    private Textes() {
    }

    /** Renvoie null si la chaîne est vide, sinon la chaîne sans espaces superflus. */
    public static String normaliser(String valeur) {
        if (valeur == null) {
            return null;
        }
        String t = valeur.trim();
        return t.isEmpty() ? null : t;
    }
}
