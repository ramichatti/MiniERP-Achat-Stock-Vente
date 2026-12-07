package tn.darcraft.erp.sauvegarde;

import java.time.LocalDateTime;

/** Une sauvegarde de la base : nom du fichier .sql, taille en octets et date de création. */
public record SauvegardeResponse(String nom, long taille, LocalDateTime date) {
}
