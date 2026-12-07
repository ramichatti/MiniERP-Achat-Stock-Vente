package tn.darcraft.erp.powerbi.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RapportPowerBiRequest(
        @NotBlank @Size(max = 100) String nom,
        @Size(max = 255) String description,
        @NotBlank @Size(max = 2000)
        @Pattern(regexp = "^https://\\S+$", message = "Le lien doit commencer par https://")
        String lien,
        Boolean actif) {
}
