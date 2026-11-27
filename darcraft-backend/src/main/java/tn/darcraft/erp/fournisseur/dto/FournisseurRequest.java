package tn.darcraft.erp.fournisseur.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record FournisseurRequest(
        @NotBlank(message = "La raison sociale est obligatoire") @Size(max = 150) String raisonSociale,
        @Pattern(regexp = "^$|^[0-9]{7}[A-Za-z]?(/[A-Za-z0-9]{1,3}){0,4}$",
                message = "Matricule fiscal invalide (format attendu : 1234567/A/M/000)")
        String matriculeFiscal,
        @Size(max = 100) String contact,
        @Pattern(regexp = "^$|^[+0-9 ()-]{8,20}$", message = "Numéro de téléphone invalide") String telephone,
        @Email(message = "Email invalide") @Size(max = 120) String email,
        @Size(max = 255) String adresse,
        @Size(max = 80) String ville,
        @Size(max = 40) String gouvernorat,
        @Size(max = 100) String specialite,
        @Size(max = 500) String notes,
        Boolean actif) {
}
