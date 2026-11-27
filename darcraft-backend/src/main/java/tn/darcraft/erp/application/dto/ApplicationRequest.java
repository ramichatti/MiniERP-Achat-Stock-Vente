package tn.darcraft.erp.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ApplicationRequest(
        @NotBlank(message = "Le nom de l'application est obligatoire")
        @Size(max = 60, message = "Le nom ne peut pas dépasser 60 caractères") String nom,
        @Size(max = 150, message = "Le slogan ne peut pas dépasser 150 caractères") String slogan) {
}
