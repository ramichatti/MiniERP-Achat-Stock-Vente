package tn.darcraft.erp.achat.dto;

import tn.darcraft.erp.achat.CommandeAchat;
import tn.darcraft.erp.achat.StatutCommandeAchat;
import tn.darcraft.erp.fournisseur.Fournisseur;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record CommandeAchatResponse(
        Long id,
        String numero,
        Long fournisseurId,
        String fournisseurCode,
        String fournisseurNom,
        String fournisseurMatricule,
        String fournisseurAdresse,
        String fournisseurTelephone,
        LocalDate dateCommande,
        LocalDate dateLivraisonPrevue,
        LocalDateTime dateReception,
        StatutCommandeAchat statut,
        BigDecimal totalHT,
        BigDecimal totalTVA,
        BigDecimal totalTTC,
        String notes,
        String creePar,
        String receptionnePar,
        int nombreLignes,
        LocalDateTime createdAt,
        List<LigneCommandeAchatResponse> lignes) {

    public static CommandeAchatResponse from(CommandeAchat c, boolean avecLignes) {
        Fournisseur f = c.getFournisseur();
        String adresse = f.getAdresse() == null ? f.getVille()
                : f.getAdresse() + (f.getVille() != null ? ", " + f.getVille() : "");
        return new CommandeAchatResponse(c.getId(), c.getNumero(), f.getId(), f.getCode(), f.getRaisonSociale(),
                f.getMatriculeFiscal(), adresse, f.getTelephone(),
                c.getDateCommande(), c.getDateLivraisonPrevue(), c.getDateReception(), c.getStatut(),
                c.getTotalHT(), c.getTotalTVA(), c.getTotalTTC(), c.getNotes(),
                c.getCreePar() != null ? c.getCreePar().getNomComplet() : null,
                c.getReceptionnePar() != null ? c.getReceptionnePar().getNomComplet() : null,
                c.getLignes().size(), c.getCreatedAt(),
                avecLignes ? c.getLignes().stream().map(LigneCommandeAchatResponse::from).toList() : List.of());
    }
}
