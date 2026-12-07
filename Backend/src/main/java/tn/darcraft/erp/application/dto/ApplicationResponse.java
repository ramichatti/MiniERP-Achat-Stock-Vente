package tn.darcraft.erp.application.dto;

/**
 * Identité de l'application (lecture publique, aussi utilisée par la page de connexion).
 * version change à chaque modification : le frontend l'ajoute à l'URL du logo pour éviter le cache.
 * devise : code ISO de la devise d'affichage des montants (TND par défaut).
 * couleur : couleur principale de l'interface (#RRGGBB, bleu #0f6cbd par défaut).
 * navigation : position des menus, HAUT (barre en haut) ou GAUCHE (barre latérale, par défaut).
 * police : police du texte (SEGOE par défaut) ; icones : style des icônes, CONTOUR (par défaut) ou PLEIN.
 */
public record ApplicationResponse(String nom, String slogan, boolean logoPersonnalise, long version, String devise,
        String couleur, String navigation, String police, String icones,
        String design,
        /* Modules désactivés par l'administrateur (menus, pages et API masqués). */
        java.util.List<String> modulesInactifs) {
}
