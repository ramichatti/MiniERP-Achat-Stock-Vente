package tn.darcraft.erp.produit;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * SKU d'un article, calculé à partir de sa fiche : NOM-DESIGN-FOURNISSEUR-NUMERO,
 * chaque partie étant abrégée simplement (majuscules, sans accents) :
 * - un seul mot      → ses 3 premières lettres   (Floral → FLO)
 * - plusieurs mots   → initiales des 3 premiers  (Atelier Céramique Nabeul → ACN)
 * Les petits mots (de, et, la, &…) sont ignorés ; une partie vide est omise.
 * Le numéro de l'article (PRD-00001 → 00001) termine le SKU : il le rend unique, même quand deux
 * fournisseurs (ou deux articles) donnent la même abréviation.
 * Exemple : Plat décoratif Nabeul / Floral / Atelier Céramique Nabeul / PRD-00001 → PDN-FLO-ACN-00001
 */
public final class Sku {

    private static final Set<String> PETITS_MOTS = Set.of(
            "DE", "DU", "DES", "D", "LA", "LE", "LES", "L", "ET", "EN", "A", "AU", "AUX", "UN", "UNE", "POUR", "SUR", "AVEC");

    private Sku() {
    }

    public static String de(Produit p) {
        return Stream.of(
                        p.getDesignation(),
                        p.getDesign(),
                        p.getFournisseur() != null ? p.getFournisseur().getRaisonSociale() : null)
                .map(Sku::abreger)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.joining("-"))
                + numero(p.getReference());
    }

    /** « PRD-00001 » → « -00001 » (chiffres du n° de l'article, unique). */
    private static String numero(String reference) {
        String chiffres = reference == null ? "" : reference.replaceAll("\\D", "");
        return chiffres.isEmpty() ? "" : "-" + chiffres;
    }

    /** « Plat décoratif Nabeul Ø40 cm » → « PDN » ; « Floral » → « FLO ». */
    static String abreger(String texte) {
        if (texte == null) {
            return "";
        }
        String propre = Normalizer.normalize(texte, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT);
        // Mots significatifs : lettres seulement (les mesures comme « 40 cm » sont ignorées)
        List<String> mots = Arrays.stream(propre.split("[^A-Z0-9]+"))
                .filter(m -> !m.isEmpty() && !PETITS_MOTS.contains(m) && m.chars().allMatch(Character::isLetter))
                .toList();
        if (mots.isEmpty()) {
            return "";
        }
        if (mots.size() == 1) {
            String m = mots.get(0);
            return m.substring(0, Math.min(3, m.length()));
        }
        return mots.stream().limit(3).map(m -> m.substring(0, 1)).collect(Collectors.joining());
    }
}
