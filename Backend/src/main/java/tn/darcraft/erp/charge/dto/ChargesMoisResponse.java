package tn.darcraft.erp.charge.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Page Charges d'un mois : salaires des vendeurs, charges saisies (électricité, internet, eau…)
 * et résultat = ventes − achats − salaires − charges.
 */
public record ChargesMoisResponse(
        /* Mois au format AAAA-MM. */
        String mois,
        BigDecimal ventes,
        BigDecimal achats,
        List<SalaireResponse> salaires,
        List<ChargeResponse> charges,
        BigDecimal totalSalaires,
        BigDecimal totalCharges,
        /* Salaires + charges. */
        BigDecimal total,
        BigDecimal resultat) {
}
