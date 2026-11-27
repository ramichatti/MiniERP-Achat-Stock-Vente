package tn.darcraft.erp.application.dto;

/**
 * Identité de l'application (lecture publique, aussi utilisée par la page de connexion).
 * version change à chaque modification : le frontend l'ajoute à l'URL du logo pour éviter le cache.
 */
public record ApplicationResponse(String nom, String slogan, boolean logoPersonnalise, long version) {
}
