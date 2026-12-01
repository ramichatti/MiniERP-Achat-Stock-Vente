package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.produit.Categorie;

import java.time.LocalDateTime;
import java.util.List;

/** Catégorie d'articles, avec sa date d'ajout dans le système et ses sous-catégories. */
public record CategorieResponse(Long id, String nom, String description, long nombreProduits, LocalDateTime createdAt,
                                List<SousCategorieResponse> sousCategories) {

    public static CategorieResponse from(Categorie c, long nombreProduits, List<SousCategorieResponse> sousCategories) {
        return new CategorieResponse(c.getId(), c.getNom(), c.getDescription(), nombreProduits, c.getCreatedAt(), sousCategories);
    }

    public static CategorieResponse from(Categorie c, long nombreProduits) {
        return from(c, nombreProduits, List.of());
    }
}
