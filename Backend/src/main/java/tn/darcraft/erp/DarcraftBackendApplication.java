package tn.darcraft.erp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableAsync;

import java.util.TimeZone;

/**
 * DarCraft - Mini-ERP pour boutique d'artisanat tunisien.
 * Modules : Achats, Stock, Ventes (local), Utilisateurs, Fournisseurs, Clients, Produits.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableAsync
public class DarcraftBackendApplication {

    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone("Africa/Tunis"));
        SpringApplication.run(DarcraftBackendApplication.class, args);
    }
}
