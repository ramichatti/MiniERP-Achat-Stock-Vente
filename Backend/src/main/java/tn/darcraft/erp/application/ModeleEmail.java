package tn.darcraft.erp.application;

import org.springframework.web.util.HtmlUtils;

/**
 * Mise en page commune des emails envoyés à l'administrateur : bandeau à la couleur de l'application,
 * titre, introduction, contenu (tableaux), bouton vers l'application et pied de page.
 * Mise en page en tableaux et styles en ligne : lisible dans Gmail, Outlook et sur téléphone.
 */
final class ModeleEmail {

    private ModeleEmail() {
    }

    static String echapper(String texte) {
        return texte == null ? "" : HtmlUtils.htmlEscape(texte);
    }

    /**
     * @param surtitre petite étiquette au-dessus du titre (ex. « Alerte stock »)
     * @param contenu  HTML déjà échappé (tableaux de détails)
     */
    static String page(String nomApp, String couleur, String surtitre, String titre, String intro, String contenu,
                       String boutonTexte, String boutonLien, String coordonnees) {
        String bouton = boutonLien == null ? "" : """
                <tr><td style="padding:8px 32px 28px">
                  <a href="%s" style="display:inline-block;background:%s;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:6px">%s</a>
                </td></tr>
                """.formatted(echapper(boutonLien), couleur, echapper(boutonTexte));
        return """
                <!DOCTYPE html>
                <html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
                <body style="margin:0;padding:0;background:#f3f2f1">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#f3f2f1;padding:24px 12px">
                <tr><td align="center">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:10px;overflow:hidden;font-family:'Segoe UI',Arial,sans-serif;color:#242424">
                    <tr><td style="background:%s;padding:18px 32px;color:#ffffff;font-size:16px;font-weight:600">%s</td></tr>
                    <tr><td style="padding:28px 32px 6px">
                      <div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:%s">%s</div>
                      <h1 style="margin:6px 0 10px;font-size:22px;line-height:1.3;font-weight:600;color:#242424">%s</h1>
                      <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#424242">%s</p>
                    </td></tr>
                    <tr><td style="padding:0 32px 18px">%s</td></tr>
                    %s
                    <tr><td style="padding:16px 32px;background:#faf9f8;border-top:1px solid #edebe9;font-size:12px;line-height:1.5;color:#616161">
                      Message automatique de %s, envoyé à l'administrateur. Merci de ne pas y répondre.%s
                    </td></tr>
                  </table>
                </td></tr>
                </table>
                </body></html>
                """.formatted(couleur, echapper(nomApp), couleur, echapper(surtitre), echapper(titre), echapper(intro),
                contenu, bouton, echapper(nomApp), coordonnees == null || coordonnees.isBlank() ? "" : "<br>" + echapper(coordonnees));
    }

    /** Tableau « libellé : valeur » (valeurs déjà échappées). */
    static String details(String[][] lignes) {
        StringBuilder sb = new StringBuilder(
                "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"border:1px solid #edebe9;border-radius:8px;border-collapse:separate;font-size:14px\">");
        for (int i = 0; i < lignes.length; i++) {
            String bord = i == 0 ? "" : "border-top:1px solid #edebe9;";
            sb.append("<tr><td style=\"").append(bord).append("padding:10px 14px;color:#616161;width:38%\">")
                    .append(echapper(lignes[i][0])).append("</td><td style=\"").append(bord)
                    .append("padding:10px 14px;font-weight:600;color:#242424\">").append(lignes[i][1]).append("</td></tr>");
        }
        return sb.append("</table>").toString();
    }

    /** Pastille colorée (Rupture, Seuil atteint). */
    static String pastille(String texte, String fond, String couleurTexte) {
        return "<span style=\"display:inline-block;padding:2px 9px;border-radius:999px;background:" + fond + ";color:"
                + couleurTexte + ";font-size:12px;font-weight:600\">" + echapper(texte) + "</span>";
    }
}
