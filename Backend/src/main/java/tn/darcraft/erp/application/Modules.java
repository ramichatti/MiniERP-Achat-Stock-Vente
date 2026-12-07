package tn.darcraft.erp.application;

import tn.darcraft.erp.common.exception.BusinessException;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * Modules de l'ERP que l'administrateur peut désactiver (dont la connexion par Face ID). Un module désactivé disparaît des menus
 * et des pages, et ses API répondent 403 (ModuleInterceptor). Articles et catégories restent toujours actifs.
 */
public final class Modules {

    public static final List<String> TOUS = List.of("ACHATS", "VENTES", "STOCK", "POWERBI", "CHARGES", "FACEID", "RECLAMATIONS");

    /** Préfixes d'API de chaque module. */
    static final Map<String, String> PREFIXES = Map.of(
            "/api/achats", "ACHATS",
            "/api/fournisseurs", "ACHATS",
            "/api/ventes", "VENTES",
            "/api/stock", "STOCK",
            "/api/powerbi", "POWERBI",
            "/api/charges", "CHARGES",
            "/api/mon-salaire", "CHARGES",
            // Connexion par Face ID (caméra) : enregistrement du visage et connexion
            "/api/auth/visage", "FACEID",
            "/api/reclamations", "RECLAMATIONS");

    private Modules() {
    }

    static List<String> lire(String valeur) {
        if (valeur == null || valeur.isBlank()) return List.of();
        return Arrays.stream(valeur.split(",")).map(String::trim).filter(TOUS::contains).distinct().toList();
    }

    static List<String> valider(List<String> modules) {
        if (modules == null) return List.of();
        for (String m : modules) {
            if (!TOUS.contains(m)) throw new BusinessException("Module inconnu : {0}", m);
        }
        // Ordre stable (celui de TOUS)
        return TOUS.stream().filter(modules::contains).toList();
    }

    /** Module d'une URL d'API, ou null. */
    static String deChemin(String chemin) {
        for (Map.Entry<String, String> e : PREFIXES.entrySet()) {
            String p = e.getKey();
            if (chemin.equals(p) || chemin.startsWith(p + "/")) return e.getValue();
        }
        return null;
    }
}
