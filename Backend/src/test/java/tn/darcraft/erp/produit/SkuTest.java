package tn.darcraft.erp.produit;

import org.junit.jupiter.api.Test;
import tn.darcraft.erp.fournisseur.Fournisseur;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SkuTest {

    @Test
    void skuAbregeNomDesignFournisseur() {
        Produit p = new Produit();
        p.setReference("PRD-00001");
        p.setCategorie(new Categorie("Poterie & Céramique", null));
        p.setDesignation("Plat décoratif Nabeul Ø40 cm");
        p.setDesign("Floral");
        p.setCouleur("Bleu et jaune");
        Fournisseur f = new Fournisseur();
        f.setRaisonSociale("Atelier Céramique Nabeul");
        p.setFournisseur(f);
        assertEquals("PDN-FLO-ACN-00001", Sku.de(p));
    }

    @Test
    void partiesVidesOmises() {
        Produit p = new Produit();
        p.setCategorie(new Categorie("Bijoux", null));
        p.setDesignation("Khomsa");
        assertEquals("KHO", Sku.de(p));
    }

    @Test
    void abreviations() {
        assertEquals("KB", Sku.abreger("Kilim berbère 80x150"));
        assertEquals("MUL", Sku.abreger("Multicolore"));
        assertEquals("TEK", Sku.abreger("Tapis El Kairouan"));
        assertEquals("", Sku.abreger("  "));
    }
}
