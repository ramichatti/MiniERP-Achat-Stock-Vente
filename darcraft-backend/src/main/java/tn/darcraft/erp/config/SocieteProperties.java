package tn.darcraft.erp.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Informations légales de la boutique, affichées sur les factures (préfixe darcraft.societe). */
@ConfigurationProperties(prefix = "darcraft.societe")
public record SocieteProperties(
        String nom,
        String slogan,
        String adresse,
        String ville,
        String telephone,
        String email,
        String matriculeFiscal,
        String registreCommerce) {
}
