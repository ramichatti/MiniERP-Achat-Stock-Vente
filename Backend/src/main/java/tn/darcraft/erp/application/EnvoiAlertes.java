package tn.darcraft.erp.application;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import static tn.darcraft.erp.application.ModeleEmail.details;
import static tn.darcraft.erp.application.ModeleEmail.echapper;
import static tn.darcraft.erp.application.ModeleEmail.pastille;

/**
 * Rédaction et envoi (en arrière-plan) des emails d'alerte à l'administrateur.
 * Une erreur d'envoi est seulement journalisée : elle ne touche jamais la vente ou la casse déjà enregistrée.
 */
@Slf4j
@Service
public class EnvoiAlertes {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm");

    private final EmailService emailService;
    private final ApplicationService applicationService;
    private final ProduitRepository produitRepository;
    private final String frontendUrl;

    public EnvoiAlertes(EmailService emailService, ApplicationService applicationService,
                        ProduitRepository produitRepository,
                        @Value("${darcraft.frontend-url:http://localhost:4200}") String frontendUrl) {
        this.emailService = emailService;
        this.applicationService = applicationService;
        this.produitRepository = produitRepository;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    /** Données d'une casse, copiées au moment de la déclaration. */
    public record Casse(String numero, String designation, String reference, int quantite, String motif,
                        BigDecimal coutUnitaire, BigDecimal perte, int stockApres, int seuil, String declarant,
                        String role, LocalDateTime date) {
    }

    @Async
    @Transactional(readOnly = true)
    public void casse(String[] destinataires, Casse c) {
        if (destinataires.length == 0) {
            return;
        }
        Identite id = identite();
        String etatStock = c.stockApres() <= 0
                ? pastille("Rupture", "#fde7e9", "#a4262c")
                : c.stockApres() <= c.seuil() ? pastille("Seuil atteint", "#fff4ce", "#8a5300") : pastille("Disponible", "#dff6dd", "#0b5a08");
        String contenu = details(new String[][] {
                {"N° de casse", "<span style=\"font-family:Consolas,monospace\">" + echapper(c.numero()) + "</span>"},
                {"Article", echapper(c.designation()) + "<br><span style=\"font-weight:400;color:#616161;font-size:12px\">SKU "
                        + echapper(c.reference()) + "</span>"},
                {"Quantité cassée", String.valueOf(c.quantite())},
                {"Motif", echapper(c.motif())},
                {"Coût unitaire (CMUP)", echapper(montant(c.coutUnitaire(), id.devise()))},
                {"Perte estimée", "<span style=\"color:#a4262c\">" + echapper(montant(c.perte(), id.devise())) + "</span>"},
                {"Stock restant", c.stockApres() + " &nbsp;" + etatStock},
                {"Déclarée par", echapper(c.declarant()) + " <span style=\"font-weight:400;color:#616161\">("
                        + echapper("ADMIN".equals(c.role()) ? "Administrateur" : "Employé") + ")</span>"},
                {"Date", echapper(c.date().format(DATE))},
        });
        String html = ModeleEmail.page(id.nom(), id.couleur(), "Casse déclarée",
                "Casse " + c.numero() + " : " + c.quantite() + " × " + c.designation(),
                "Une casse vient d'être déclarée en magasin. L'article est sorti du stock ; la perte estimée est calculée au coût moyen (CMUP).",
                contenu, "Voir les écritures de stock", frontendUrl + "/stock/mouvements?type=SORTIE_CASSE", id.coordonnees());
        envoyer(destinataires, "[" + id.nom() + "] Casse " + c.numero() + " – " + c.quantite() + " × " + c.designation()
                + " (perte " + montant(c.perte(), id.devise()) + ")", html);
    }

    /**
     * Liste « À commander » (articles au seuil ou en rupture), groupée par fournisseur.
     * nouveaux : articles qui viennent de passer sous le seuil (mis en avant) ; manuel : envoi depuis les paramètres.
     */
    @Async
    @Transactional(readOnly = true)
    public void aCommander(String[] destinataires, List<Long> nouveaux, boolean manuel) {
        if (destinataires.length == 0) {
            return;
        }
        Identite id = identite();
        List<Produit> produits = produitRepository.sousSeuil();
        long ruptures = produits.stream().filter(p -> p.getQuantiteStock() <= 0).count();
        BigDecimal coutTotal = BigDecimal.ZERO;

        // Articles qui viennent d'atteindre le seuil
        StringBuilder enTete = new StringBuilder();
        List<Produit> recents = produits.stream().filter(p -> nouveaux.contains(p.getId())).toList();
        if (!recents.isEmpty()) {
            enTete.append("<div style=\"margin:0 0 16px;padding:12px 14px;border-left:4px solid #c19c00;background:#fffbe6;border-radius:4px;font-size:14px\"><strong>")
                    .append(recents.size() == 1 ? "Vient d'atteindre son seuil :" : "Viennent d'atteindre leur seuil :")
                    .append("</strong> ");
            enTete.append(String.join(", ", recents.stream()
                    .map(p -> echapper(p.getDesignation()) + " (stock " + p.getQuantiteStock() + ")").toList()));
            enTete.append("</div>");
        }

        // Tableau par fournisseur
        Map<String, List<Produit>> parFournisseur = new LinkedHashMap<>();
        for (Produit p : produits) {
            String f = p.getFournisseur() == null ? "Sans fournisseur" : p.getFournisseur().getRaisonSociale();
            parFournisseur.computeIfAbsent(f, k -> new java.util.ArrayList<>()).add(p);
        }
        StringBuilder table = new StringBuilder(
                "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"border:1px solid #edebe9;border-radius:8px;border-collapse:separate;font-size:13px\">"
                        + "<tr style=\"background:#faf9f8;color:#616161;font-size:12px\">"
                        + "<td style=\"padding:9px 12px\">Article</td><td style=\"padding:9px 8px;text-align:right\">Stock</td>"
                        + "<td style=\"padding:9px 8px;text-align:right\">Seuil</td><td style=\"padding:9px 12px;text-align:right\">À commander</td></tr>");
        for (Map.Entry<String, List<Produit>> g : parFournisseur.entrySet()) {
            table.append("<tr><td colspan=\"4\" style=\"padding:10px 12px 6px;border-top:1px solid #edebe9;font-weight:700;color:")
                    .append(id.couleur()).append("\">").append(echapper(g.getKey())).append("</td></tr>");
            for (Produit p : g.getValue()) {
                int aCommander = Math.max(p.getSeuilQuantite() - p.getQuantiteStock() + 1, 1);
                if (p.getPrixAchatHT() != null) {
                    coutTotal = coutTotal.add(p.getPrixAchatHT().multiply(BigDecimal.valueOf(aCommander)));
                }
                String etat = p.getQuantiteStock() <= 0 ? pastille("Rupture", "#fde7e9", "#a4262c") : pastille("Seuil", "#fff4ce", "#8a5300");
                boolean nouveau = nouveaux.contains(p.getId());
                table.append("<tr").append(nouveau ? " style=\"background:#fffbe6\"" : "").append(">")
                        .append("<td style=\"padding:8px 12px;border-top:1px solid #f3f2f1\"><strong>").append(echapper(p.getDesignation()))
                        .append("</strong><br><span style=\"color:#616161;font-size:12px\">SKU ").append(echapper(p.getReference()))
                        .append("</span></td>")
                        .append("<td style=\"padding:8px;border-top:1px solid #f3f2f1;text-align:right;white-space:nowrap\">")
                        .append(p.getQuantiteStock()).append("&nbsp;").append(etat).append("</td>")
                        .append("<td style=\"padding:8px;border-top:1px solid #f3f2f1;text-align:right;color:#616161\">").append(p.getSeuilQuantite()).append("</td>")
                        .append("<td style=\"padding:8px 12px;border-top:1px solid #f3f2f1;text-align:right;font-weight:700\">").append(aCommander).append("</td></tr>");
            }
        }
        table.append("</table>");

        String resume = details(new String[][] {
                {"Articles à commander", String.valueOf(produits.size())},
                {"Dont en rupture", ruptures > 0 ? "<span style=\"color:#a4262c\">" + ruptures + "</span>" : "0"},
                {"Coût estimé (quantités suggérées)", echapper(montant(coutTotal, id.devise()))},
        });

        String contenu = produits.isEmpty()
                ? "<p style=\"font-size:14px;color:#0b5a08\">Rien à commander : tous les stocks sont au-dessus de leur seuil.</p>"
                : enTete + resume + "<div style=\"height:16px\"></div>" + table;
        String titre = manuel ? "Récapitulatif des articles à commander"
                : recents.size() == 1 ? recents.get(0).getDesignation() + " a atteint son seuil"
                : recents.size() + " articles ont atteint leur seuil";
        String intro = manuel
                ? "Voici la liste actuelle des articles au seuil ou en rupture, groupés par fournisseur, avec les quantités suggérées."
                : "Après la dernière opération, le stock de cet article est au seuil ou en rupture. Voici la liste complète à réapprovisionner, groupée par fournisseur.";
        String html = ModeleEmail.page(id.nom(), id.couleur(), "Alerte stock · À commander", titre, intro, contenu,
                "Ouvrir « À commander »", frontendUrl + "/a-commander", id.coordonnees());
        String sujet = "[" + id.nom() + "] " + (manuel ? "À commander : " + produits.size() + " article(s)"
                : "Stock bas : " + titre) + (ruptures > 0 ? " – " + ruptures + " en rupture" : "");
        envoyer(destinataires, sujet, html);
    }

    /** Deux essais (coupure réseau passagère) ; un échec est seulement journalisé. */
    private void envoyer(String[] destinataires, String sujet, String html) {
        for (int essai = 1; essai <= 2; essai++) {
            try {
                emailService.envoyer(destinataires, sujet, html);
                return;
            } catch (Exception e) {
                log.warn("Alerte administrateur non envoyée (essai {}/2, {}) : {}", essai, sujet, e.getMessage());
                if (essai == 1) {
                    try {
                        Thread.sleep(3000);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return;
                    }
                }
            }
        }
    }

    private record Identite(String nom, String couleur, String devise, String coordonnees) {
    }

    private Identite identite() {
        var app = applicationService.lire();
        ParametreApplication p = applicationService.parametres();
        String couleur = app.couleur() != null && app.couleur().matches("#[0-9a-fA-F]{6}") ? app.couleur() : "#0f6cbd";
        String coordonnees = String.join(" · ", java.util.stream.Stream.of(p.getTelephone(), p.getEmail())
                .filter(s -> s != null && !s.isBlank()).toList());
        return new Identite(app.nom(), couleur, app.devise() == null ? "TND" : app.devise(), coordonnees);
    }

    /** 1 234,500 DT (3 décimales pour le dinar, 2 sinon). */
    private static String montant(BigDecimal valeur, String devise) {
        boolean dinar = "TND".equals(devise);
        int decimales = dinar ? 3 : 2;
        DecimalFormatSymbols s = DecimalFormatSymbols.getInstance(Locale.FRANCE);
        s.setGroupingSeparator(' ');
        DecimalFormat f = new DecimalFormat(dinar ? "#,##0.000" : "#,##0.00", s);
        BigDecimal v = (valeur == null ? BigDecimal.ZERO : valeur).setScale(decimales, RoundingMode.HALF_UP);
        String symbole = switch (devise) {
            case "TND" -> "DT";
            case "EUR" -> "€";
            case "USD" -> "$";
            default -> devise;
        };
        return f.format(v) + " " + symbole;
    }
}
