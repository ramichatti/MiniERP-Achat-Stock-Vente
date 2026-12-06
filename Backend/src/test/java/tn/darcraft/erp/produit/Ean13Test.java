package tn.darcraft.erp.produit;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class Ean13Test {

    @Test
    void codeReelValide() {
        assertTrue(Ean13.estValide("4006381333931"));   // exemple EAN-13 classique
        assertTrue(Ean13.estValide("6191234567897"));   // préfixe 619 = Tunisie
    }

    @Test
    void controleOuFormatIncorrect() {
        assertFalse(Ean13.estValide("4006381333932"));
        assertFalse(Ean13.estValide("400638133393"));
        assertFalse(Ean13.estValide("40063813339A1"));
        assertFalse(Ean13.estValide(null));
    }

    @Test
    void codeInterneDuMagasin() {
        assertEquals("6190000000019", Ean13.interne(1));
        assertEquals("6190000000026", Ean13.interne(2));
        assertTrue(Ean13.interne(3).startsWith("619"));
        assertEquals("2000000000015", Ean13.ancienInterne(1));
        assertTrue(Ean13.estValide(Ean13.interne(25)));
    }
}
