package tn.darcraft.erp.fournisseur.dto;

import tn.darcraft.erp.fournisseur.Fournisseur;

import java.time.LocalDateTime;

public record FournisseurResponse(
        Long id,
        String code,
        String raisonSociale,
        String matriculeFiscal,
        String contact,
        String telephone,
        String email,
        String adresse,
        String ville,
        String gouvernorat,
        String specialite,
        String notes,
        boolean actif,
        LocalDateTime createdAt) {

    public static FournisseurResponse from(Fournisseur f) {
        return new FournisseurResponse(f.getId(), f.getCode(), f.getRaisonSociale(), f.getMatriculeFiscal(),
                f.getContact(), f.getTelephone(), f.getEmail(), f.getAdresse(), f.getVille(), f.getGouvernorat(),
                f.getSpecialite(), f.getNotes(), f.isActif(), f.getCreatedAt());
    }
}
