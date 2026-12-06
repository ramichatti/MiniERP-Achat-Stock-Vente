package tn.darcraft.erp.charge;

import tn.darcraft.erp.common.Montants;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Salaire des vendeurs : (prix de vente − prix vendeur) × quantité × taux de commission.
 * Une ligne vendue au prix vendeur ou en dessous ne rapporte rien (jamais de montant négatif).
 */
public final class Commissions {

    private static final BigDecimal CENT = BigDecimal.valueOf(100);

    private Commissions() {
    }

    /** Montant vendu au-dessus du prix vendeur sur une ligne : max(0, PU − prix vendeur) × quantité. */
    public static BigDecimal surplus(BigDecimal prixUnitaire, BigDecimal prixVendeur, int quantite) {
        if (prixUnitaire == null || prixVendeur == null || quantite <= 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal ecart = prixUnitaire.subtract(prixVendeur);
        return ecart.signum() > 0 ? Montants.arrondir(ecart.multiply(BigDecimal.valueOf(quantite))) : BigDecimal.ZERO;
    }

    /** Salaire = surplus × taux / 100, arrondi au millime. */
    public static BigDecimal salaire(BigDecimal surplus, BigDecimal tauxCommission) {
        if (surplus == null || tauxCommission == null) {
            return BigDecimal.ZERO;
        }
        return Montants.arrondir(surplus.multiply(tauxCommission).divide(CENT, 6, RoundingMode.HALF_UP));
    }
}
