package tn.darcraft.erp.produit;

/**
 * Code-barres EAN-13 : 12 chiffres + 1 chiffre de contrôle.
 * Un article sans code-barres reçoit un code commençant par 619 (préfixe GS1 de la Tunisie)
 * construit à partir de son identifiant : 619 + identifiant sur 9 chiffres + contrôle.
 */
public final class Ean13 {

    /** 3 premiers chiffres des codes attribués par l'application. */
    public static final String PREFIXE = "619";

    /** Préfixe des codes attribués par l'ancienne version (remplacés au démarrage). */
    static final String ANCIEN_PREFIXE = "200";

    private Ean13() {
    }

    /** Vrai si le texte a 13 chiffres et un chiffre de contrôle correct. */
    public static boolean estValide(String code) {
        return code != null && code.matches("\\d{13}") && controle(code.substring(0, 12)) == code.charAt(12) - '0';
    }

    /** Code de l'article n° id : 619 000 000 001 + contrôle → 6190000000019. */
    public static String interne(long id) {
        return avecPrefixe(PREFIXE, id);
    }

    /** Code que l'ancienne version attribuait à l'article n° id (200…). */
    static String ancienInterne(long id) {
        return avecPrefixe(ANCIEN_PREFIXE, id);
    }

    private static String avecPrefixe(String prefixe, long id) {
        String base = prefixe + String.format("%09d", id);
        return base + controle(base);
    }

    /** Chiffre de contrôle EAN-13 des 12 premiers chiffres (poids 1, 3, 1, 3…). */
    static int controle(String douzeChiffres) {
        int somme = 0;
        for (int i = 0; i < 12; i++) {
            int chiffre = douzeChiffres.charAt(i) - '0';
            somme += (i % 2 == 0) ? chiffre : chiffre * 3;
        }
        return (10 - somme % 10) % 10;
    }
}
