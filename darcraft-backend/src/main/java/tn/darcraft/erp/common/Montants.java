package tn.darcraft.erp.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Calculs monétaires en dinar tunisien (TND, 3 décimales = millimes). */
public final class Montants {

    public static final int ECHELLE = 3;
    private static final BigDecimal CENT = BigDecimal.valueOf(100);

    private Montants() {
    }

    public static BigDecimal arrondir(BigDecimal valeur) {
        return nz(valeur).setScale(ECHELLE, RoundingMode.HALF_UP);
    }

    public static BigDecimal nz(BigDecimal valeur) {
        return valeur == null ? BigDecimal.ZERO : valeur;
    }

    /** Montant brut HT = prix unitaire x quantité. */
    public static BigDecimal brut(BigDecimal prixUnitaire, int quantite) {
        return arrondir(nz(prixUnitaire).multiply(BigDecimal.valueOf(quantite)));
    }

    /** Montant HT net après remise (exprimée en pourcentage). */
    public static BigDecimal ht(BigDecimal prixUnitaire, int quantite, BigDecimal remisePourcent) {
        BigDecimal brut = nz(prixUnitaire).multiply(BigDecimal.valueOf(quantite));
        BigDecimal remise = nz(remisePourcent);
        if (remise.signum() > 0) {
            brut = brut.multiply(CENT.subtract(remise)).divide(CENT, 6, RoundingMode.HALF_UP);
        }
        return arrondir(brut);
    }

    /** Montant d'une ligne après une réduction globale en dinars : PU x quantité - réduction (jamais négatif). */
    public static BigDecimal montantApresReduction(BigDecimal prixUnitaire, int quantite, BigDecimal reductionLigne) {
        BigDecimal brut = nz(prixUnitaire).multiply(BigDecimal.valueOf(quantite));
        return arrondir(brut.subtract(nz(reductionLigne)).max(BigDecimal.ZERO));
    }

    /** Part HT d'un montant TTC : TTC / (1 + taux / 100). */
    public static BigDecimal htDepuisTtc(BigDecimal montantTTC, BigDecimal tauxTva) {
        BigDecimal diviseur = BigDecimal.ONE.add(nz(tauxTva).divide(CENT, 6, RoundingMode.HALF_UP));
        return nz(montantTTC).divide(diviseur, ECHELLE, RoundingMode.HALF_UP);
    }

    /** Montant de TVA = HT x taux / 100. */
    public static BigDecimal tva(BigDecimal montantHT, BigDecimal tauxTva) {
        return arrondir(nz(montantHT).multiply(nz(tauxTva)).divide(CENT, 6, RoundingMode.HALF_UP));
    }

    /** Prix TTC à partir d'un prix HT et d'un taux de TVA. */
    public static BigDecimal ttc(BigDecimal prixHT, BigDecimal tauxTva) {
        return arrondir(nz(prixHT).add(tva(prixHT, tauxTva)));
    }
}
