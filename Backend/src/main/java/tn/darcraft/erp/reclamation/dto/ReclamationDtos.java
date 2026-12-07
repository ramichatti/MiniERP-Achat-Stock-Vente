package tn.darcraft.erp.reclamation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.darcraft.erp.reclamation.CategorieReclamation;
import tn.darcraft.erp.reclamation.PrioriteReclamation;
import tn.darcraft.erp.reclamation.Reclamation;
import tn.darcraft.erp.reclamation.StatutReclamation;

import java.time.LocalDateTime;

public final class ReclamationDtos {

    private ReclamationDtos() {
    }

    public record Creation(
            @NotBlank(message = "L'objet est obligatoire") @Size(max = 120) String objet,
            @NotBlank(message = "La description est obligatoire") @Size(max = 2000) String description,
            @NotNull(message = "La catégorie est obligatoire") CategorieReclamation categorie,
            @NotNull(message = "La priorité est obligatoire") PrioriteReclamation priorite) {
    }

    /** Réponse de l'administrateur (résolution ou rejet). */
    public record Reponse(@NotBlank(message = "La réponse est obligatoire") @Size(max = 2000) String reponse) {
    }

    /** Compteurs pour les onglets et le badge du menu. */
    public record Compteurs(long ouvertes, long enCours, long resolues, long rejetees) {
    }

    public record Vue(
            Long id,
            String numero,
            String objet,
            String description,
            CategorieReclamation categorie,
            PrioriteReclamation priorite,
            StatutReclamation statut,
            Long auteurId,
            String auteur,
            Long auteurPhotoVersion,
            String traitePar,
            String reponse,
            LocalDateTime createdAt,
            LocalDateTime datePriseEnCharge,
            LocalDateTime dateCloture) {

        public static Vue from(Reclamation r) {
            return new Vue(r.getId(), r.getNumero(), r.getObjet(), r.getDescription(), r.getCategorie(), r.getPriorite(),
                    r.getStatut(), r.getAuteur().getId(), r.getAuteur().getNomComplet(), r.getAuteur().getPhotoVersion(),
                    r.getTraitePar() != null ? r.getTraitePar().getNomComplet() : null, r.getReponse(),
                    r.getCreatedAt(), r.getDatePriseEnCharge(), r.getDateCloture());
        }
    }
}
