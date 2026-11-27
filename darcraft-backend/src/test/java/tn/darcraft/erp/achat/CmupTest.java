package tn.darcraft.erp.achat;

import org.junit.jupiter.api.Test;
import tn.darcraft.erp.produit.Produit;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Vérifie le calcul du coût moyen unitaire pondéré lors d'une réception fournisseur. */
class CmupTest {

    @Test
    void cmupPondereEntreStockEtReception() {
        Produit p = new Produit();
        p.setQuantiteStock(10);
        p.setPrixAchatHT(new BigDecimal("40.000"));
        // (10 x 40 + 10 x 50) / 20 = 45.000
        assertEquals(new BigDecimal("45.000"), AchatService.calculerCmup(p, 10, new BigDecimal("50.000")));
    }

    @Test
    void cmupSansStockPrendLePrixRecu() {
        Produit p = new Produit();
        p.setQuantiteStock(0);
        p.setPrixAchatHT(new BigDecimal("40.000"));
        assertEquals(new BigDecimal("52.500"), AchatService.calculerCmup(p, 4, new BigDecimal("52.5")));
    }
}
