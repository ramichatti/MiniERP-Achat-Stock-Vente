package tn.darcraft.erp.powerbi.dto;

import tn.darcraft.erp.powerbi.RapportPowerBi;

import java.time.LocalDateTime;

public record RapportPowerBiResponse(Long id, String nom, String description, String lien, boolean actif, LocalDateTime createdAt) {

    public static RapportPowerBiResponse from(RapportPowerBi r) {
        return new RapportPowerBiResponse(r.getId(), r.getNom(), r.getDescription(), r.getLien(), r.isActif(), r.getCreatedAt());
    }
}
