package tn.darcraft.erp.common;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.i18n.Messages;

import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Messages de l'API : français par défaut, anglais avec Accept-Language: en. */
class MessagesTest {

    @AfterEach
    void reinitialiser() {
        LocaleContextHolder.resetLocaleContext();
    }

    @Test
    void messageMetierEnFrancais() {
        LocaleContextHolder.setLocale(Locale.FRENCH);
        BusinessException e = new BusinessException("Stock insuffisant pour « {0} » ({1}) : disponible {2}, demandé {3}",
                "Khomsa", "BIJ-001", 2, 5);
        assertEquals("Stock insuffisant pour « Khomsa » (BIJ-001) : disponible 2, demandé 5", e.getMessageTraduit());
    }

    @Test
    void messageMetierEnAnglais() {
        LocaleContextHolder.setLocale(Locale.ENGLISH);
        BusinessException e = new BusinessException("Stock insuffisant pour « {0} » ({1}) : disponible {2}, demandé {3}",
                "Khomsa", "BIJ-001", 2, 5);
        assertEquals("Insufficient stock for “Khomsa” (BIJ-001): available 2, requested 5", e.getMessageTraduit());
    }

    @Test
    void introuvableEtValidationEnAnglais() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("en-GB"));
        assertEquals("Item not found (id = 12)", NotFoundException.of("Produit", 12).getMessageTraduit());
        assertEquals("Supplier is required", Messages.traduire("Le fournisseur est obligatoire"));
    }

    @Test
    void prixUnitaireASaisir() {
        BusinessException e = new BusinessException("Saisissez le prix unitaire de « {0} » ({1})", "Plat", "PRD-00001");
        LocaleContextHolder.setLocale(Locale.FRENCH);
        assertEquals("Saisissez le prix unitaire de « Plat » (PRD-00001)", e.getMessageTraduit());
        LocaleContextHolder.setLocale(Locale.ENGLISH);
        assertEquals("Enter the unit price of “Plat” (PRD-00001)", e.getMessageTraduit());
    }

    @Test
    void texteInconnuResteEnFrancais() {
        LocaleContextHolder.setLocale(Locale.ENGLISH);
        assertEquals("Texte sans traduction", Messages.traduire("Texte sans traduction"));
    }
}
