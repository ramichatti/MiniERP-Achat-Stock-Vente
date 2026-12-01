package tn.darcraft.erp.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Valeurs initiales de l'identité de la boutique (préfixe darcraft.societe), copiées une seule fois
 * dans les « Paramètres de l'application » : l'administrateur les modifie ensuite depuis l'application.
 */
@ConfigurationProperties(prefix = "darcraft.societe")
public record SocieteProperties(
        String nom,
        String slogan,
        String telephone,
        String email,
        String matriculeFiscal) {
}
