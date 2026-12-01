package tn.darcraft.erp.produit.dto;

import tn.darcraft.erp.produit.SousCategorie;

import java.time.LocalDateTime;

/** Sous-catégorie, avec sa catégorie parente et son nombre d'articles. */
public record SousCategorieResponse(Long id, String nom, String description, Long categorieId, String categorieNom,
                                    long nombreProduits, LocalDateTime createdAt) {

    public static SousCategorieResponse from(SousCategorie s, long nombreProduits) {
        return new SousCategorieResponse(s.getId(), s.getNom(), s.getDescription(), s.getCategorie().getId(),
                s.getCategorie().getNom(), nombreProduits, s.getCreatedAt());
    }
}
