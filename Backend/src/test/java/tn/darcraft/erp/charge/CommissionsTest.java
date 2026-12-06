package tn.darcraft.erp.charge;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Salaire du vendeur = (prix de vente − prix vendeur) × quantité × taux. */
class CommissionsTest {

    @Test
    void surplusAuDessusDuPrixVendeur() {
        // (120 − 101,150) × 2 = 37,700
        assertEquals(new BigDecimal("37.700"), Commissions.surplus(new BigDecimal("120.000"), new BigDecimal("101.150"), 2));
    }

    @Test
    void aucunSurplusAuPrixVendeurOuEnDessous() {
        assertEquals(BigDecimal.ZERO, Commissions.surplus(new BigDecimal("101.150"), new BigDecimal("101.150"), 3));
        assertEquals(BigDecimal.ZERO, Commissions.surplus(new BigDecimal("95.000"), new BigDecimal("101.150"), 1));
        // Vente ancienne sans prix vendeur enregistré
        assertEquals(BigDecimal.ZERO, Commissions.surplus(new BigDecimal("95.000"), null, 1));
    }

    @Test
    void salaireEgalSurplusFoisTaux() {
        // 37,700 × 10 % = 3,770
        assertEquals(new BigDecimal("3.770"), Commissions.salaire(new BigDecimal("37.700"), new BigDecimal("10.00")));
        // Arrondi au millime : 33,333 × 7,5 % = 2,499975 → 2,500
        assertEquals(new BigDecimal("2.500"), Commissions.salaire(new BigDecimal("33.333"), new BigDecimal("7.50")));
        assertEquals(new BigDecimal("0.000"), Commissions.salaire(new BigDecimal("50.000"), BigDecimal.ZERO));
    }
}
