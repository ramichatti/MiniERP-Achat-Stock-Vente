package tn.darcraft.erp.common;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class MontantsTest {

    @Test
    void calculeHtAvecRemise() {
        // 2 x 85.000 avec 10 % de remise = 153.000
        assertEquals(new BigDecimal("153.000"), Montants.ht(new BigDecimal("85.000"), 2, new BigDecimal("10")));
    }

    @Test
    void calculeHtSansRemise() {
        assertEquals(new BigDecimal("255.000"), Montants.ht(new BigDecimal("85"), 3, null));
    }

    @Test
    void montantDeLigneEgalQuantiteFoisPrix() {
        // 3 x 25 = 75.000 ; 3 x 13.3333 = 40.000 (arrondi au millime)
        assertEquals(new BigDecimal("75.000"), Montants.brut(new BigDecimal("25"), 3));
        assertEquals(new BigDecimal("40.000"), Montants.brut(new BigDecimal("13.3333"), 3));
    }

    @Test
    void partHtDUnMontantTtc() {
        // 119.000 TTC à 19 % = 100.000 HT (+ 19.000 de TVA)
        assertEquals(new BigDecimal("100.000"), Montants.htDepuisTtc(new BigDecimal("119.000"), new BigDecimal("19")));
    }

    @Test
    void calculeTvaA19Pourcent() {
        assertEquals(new BigDecimal("16.150"), Montants.tva(new BigDecimal("85.000"), new BigDecimal("19")));
    }

    @Test
    void calculeTtc() {
        assertEquals(new BigDecimal("101.150"), Montants.ttc(new BigDecimal("85.000"), new BigDecimal("19")));
    }

    @Test
    void arrondiAuMillime() {
        assertEquals(new BigDecimal("1.235"), Montants.arrondir(new BigDecimal("1.2345")));
    }
}
