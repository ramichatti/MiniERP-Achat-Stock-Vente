package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.produit.Categorie;

public record CategorieResponse(Long id, String nom, String description, long nombreProduits) {

    public static CategorieResponse from(Categorie c, long nombreProduits) {
        return new CategorieResponse(c.getId(), c.getNom(), c.getDescription(), nombreProduits);
    }
}
