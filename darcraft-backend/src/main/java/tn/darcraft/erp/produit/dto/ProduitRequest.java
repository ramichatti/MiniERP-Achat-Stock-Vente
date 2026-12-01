package tn.darcraft.erp.produit.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Fiche article. L'écran envoie seulement : nom, catégorie, description, couleur et design.
 * Les autres champs (fournisseur, origine, matière, unité, prix, TVA) sont facultatifs :
 * à la modification, un champ absent (null) garde sa valeur actuelle.
 */
public record ProduitRequest(
        /* Optionnelle : générée automatiquement (PRD-00001) si vide. */
        @Size(max = 30) String reference,
        /* Nom de l'article. */
        @NotBlank(message = "Le nom de l'article est obligatoire") @Size(max = 150) String designation,
        @Size(max = 1000) String description,
        @NotNull(message = "La catégorie est obligatoire") Long categorieId,
        Long fournisseurId,
        @Size(max = 80) String origine,
        @Size(max = 80) String matiere,
        @Size(max = 50) String couleur,
        @Size(max = 80) String design,
        @Size(max = 20) String unite,
        /* Coût unitaire : normalement calculé par les achats (CMUP). */
        @DecimalMin(value = "0.0", message = "Le prix d'achat doit être positif") BigDecimal prixAchatHT,
        /* Prix de vente proposé : le prix réel est saisi sur chaque ligne de vente. */
        @DecimalMin(value = "0.0", message = "Le prix de vente doit être positif") BigDecimal prixVenteHT,
        @DecimalMin(value = "0.0") @DecimalMax(value = "100.0") BigDecimal tauxTva,
        Boolean actif,
        /* Seuil de quantité (saisi dans la fiche article), 0 si absent. */
        @Min(value = 0, message = "Le seuil de quantité doit être positif ou nul") Integer seuilQuantite,
        /* Code-barres EAN-13 ; vide : code interne attribué automatiquement. */
        @Pattern(regexp = "^$|^[0-9]{13}$", message = "Le code-barres doit contenir 13 chiffres (EAN-13)") String codeBarres,
        /* Sous-catégorie (facultative), de la catégorie choisie. */
        Long sousCategorieId) {
}
