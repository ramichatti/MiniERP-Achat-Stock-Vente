package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.produit.Categorie;

import java.time.LocalDateTime;

/** Catégorie d'articles, avec sa date d'ajout dans le système. */
public record CategorieResponse(Long id, String nom, String description, long nombreProduits, LocalDateTime createdAt) {

    public static CategorieResponse from(Categorie c, long nombreProduits) {
        return new CategorieResponse(c.getId(), c.getNom(), c.getDescription(), nombreProduits, c.getCreatedAt());
    }
}
