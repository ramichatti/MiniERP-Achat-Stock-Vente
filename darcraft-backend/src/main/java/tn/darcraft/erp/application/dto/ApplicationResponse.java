package tn.darcraft.erp.application.dto;

/**
 * Identité de l'application (lecture publique, aussi utilisée par la page de connexion).
 * version change à chaque modification : le frontend l'ajoute à l'URL du logo pour éviter le cache.
 * devise : code ISO de la devise d'affichage des montants (TND par défaut).
 * couleur : couleur principale de l'interface (#RRGGBB, sarcelle #00777f par défaut).
 */
public record ApplicationResponse(String nom, String slogan, boolean logoPersonnalise, long version, String devise,
        String couleur) {
}
