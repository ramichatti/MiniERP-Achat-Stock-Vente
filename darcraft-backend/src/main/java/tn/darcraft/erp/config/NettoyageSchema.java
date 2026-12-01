package tn.darcraft.erp.config;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Supprime au démarrage les colonnes des anciennes versions que l'application n'utilise plus.
 * Hibernate (ddl-auto=update) ajoute les colonnes mais ne les supprime jamais : sans ce nettoyage,
 * une base créée avant ces versions refuserait les nouveaux articles, ventes et achats
 * (colonnes obligatoires que l'application ne remplit plus).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class NettoyageSchema implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(NettoyageSchema.class);

    /** Colonnes obsolètes : table, colonne. */
    private static final List<String[]> COLONNES_OBSOLETES = List.of(
            new String[]{"produits", "stock_minimum"},         // ancien stock de sécurité
            new String[]{"ventes", "total_remise"},            // anciennes réductions de vente
            new String[]{"lignes_vente", "reduction"},
            new String[]{"lignes_vente", "montant_remise"},
            new String[]{"commandes_achat", "total_remise"},   // anciennes réductions d'achat
            new String[]{"lignes_commande_achat", "reduction"});

    private final JdbcTemplate jdbc;

    @Override
    public void run(String... args) {
        for (String[] c : COLONNES_OBSOLETES) {
            Integer existe = jdbc.queryForObject(
                    "select count(*) from information_schema.columns "
                            + "where table_schema = database() and table_name = ? and column_name = ?",
                    Integer.class, c[0], c[1]);
            if (existe != null && existe > 0) {
                jdbc.execute("alter table " + c[0] + " drop column " + c[1]);
                log.info("Colonne obsolète supprimée : {}.{}", c[0], c[1]);
            }
        }
    }
}
