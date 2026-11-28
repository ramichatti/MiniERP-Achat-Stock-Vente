package tn.darcraft.erp.achat.dto;

import tn.darcraft.erp.achat.CommandeAchat;
import tn.darcraft.erp.fournisseur.Fournisseur;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Facture d'achat (toujours réceptionnée). */
public record CommandeAchatResponse(
        Long id,
        String numero,
        Long fournisseurId,
        String fournisseurCode,
        String fournisseurNom,
        String fournisseurMatricule,
        String fournisseurAdresse,
        String fournisseurTelephone,
        LocalDate dateAchat,
        LocalDateTime dateReception,
        BigDecimal totalRemise,
        BigDecimal montantTotal,
        String notes,
        String creePar,
        int nombreLignes,
        int nombreArticles,
        LocalDateTime createdAt,
        List<LigneCommandeAchatResponse> lignes) {

    public static CommandeAchatResponse from(CommandeAchat c, boolean avecLignes) {
        Fournisseur f = c.getFournisseur();
        String adresse = f.getAdresse() == null ? f.getVille()
                : f.getAdresse() + (f.getVille() != null ? ", " + f.getVille() : "");
        int articles = c.getLignes().stream().mapToInt(l -> l.getQuantite()).sum();
        return new CommandeAchatResponse(c.getId(), c.getNumero(), f.getId(), f.getCode(), f.getRaisonSociale(),
                f.getMatriculeFiscal(), adresse, f.getTelephone(), c.getDateAchat(), c.getDateReception(),
                c.getTotalRemise(), c.getMontantTotal(), c.getNotes(),
                c.getCreePar() != null ? c.getCreePar().getNomComplet() : null,
                c.getLignes().size(), articles, c.getCreatedAt(),
                avecLignes ? c.getLignes().stream().map(LigneCommandeAchatResponse::from).toList() : List.of());
    }
}
