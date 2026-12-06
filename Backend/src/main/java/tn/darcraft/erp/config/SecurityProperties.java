package tn.darcraft.erp.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/** Propriétés de sécurité (préfixe darcraft.security). */
@ConfigurationProperties(prefix = "darcraft.security")
public record SecurityProperties(String jwtSecret, long jwtExpirationHours, List<String> corsOrigins) {
}
