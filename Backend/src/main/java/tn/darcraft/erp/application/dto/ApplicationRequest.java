package tn.darcraft.erp.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Identité, coordonnées, devise, couleur et navigation de la boutique (Administration > Paramètres de l'application). */
public record ApplicationRequest(
        @NotBlank(message = "Le nom de l'application est obligatoire")
        @Size(max = 60, message = "Le nom ne peut pas dépasser 60 caractères") String nom,
        /* Description de la boutique (champ historique « slogan »). */
        @Size(max = 150, message = "La description ne peut pas dépasser 150 caractères") String slogan,
        @Pattern(regexp = "^$|^[0-9]{7}[A-Za-z]?(/[A-Za-z0-9]{1,3}){0,4}$",
                message = "Matricule fiscal invalide (format attendu : 1234567/A/M/000)")
        String matriculeFiscal,
        @Email(message = "Email invalide") @Size(max = 120) String email,
        @Pattern(regexp = "^$|^[+0-9 ()-]{8,20}$", message = "Numéro de téléphone invalide") String telephone,
        /* Devise d'affichage des montants ; vide = TND. */
        @Pattern(regexp = "^$|^(TND|EUR|USD|GBP|MAD|DZD)$", message = "Devise non prise en charge")
        String devise,
        /* Couleur principale de l'application (#RRGGBB) ; vide = bleu #0f6cbd par défaut. */
        @Pattern(regexp = "^$|^#[0-9A-Fa-f]{6}$", message = "Couleur invalide (format attendu : #RRGGBB)")
        String couleur,
        /* Position des menus : HAUT (barre en haut) ou GAUCHE (barre latérale) ; vide = HAUT. */
        @Pattern(regexp = "^$|^(HAUT|GAUCHE)$", message = "Navigation non prise en charge (HAUT ou GAUCHE)")
        String navigation,
        /* Police du texte ; vide = SEGOE (Segoe UI). */
        @Pattern(regexp = "^$|^(SEGOE|INTER|POPPINS|ROBOTO|NUNITO|CAIRO)$", message = "Police non prise en charge")
        String police,
        /* Style des icônes : CONTOUR ou PLEIN ; vide = CONTOUR. */
        @Pattern(regexp = "^$|^(CONTOUR|PLEIN)$", message = "Style d'icônes non pris en charge (CONTOUR ou PLEIN)")
        String icones,
        /* Style de l'interface : CLASSIQUE, MODERNE ou EPURE ; vide = CLASSIQUE. */
        @Pattern(regexp = "^$|^(CLASSIQUE|MODERNE|EPURE)$", message = "Style d'interface non pris en charge")
        String design) {
}
