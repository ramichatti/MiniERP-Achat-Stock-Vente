package tn.darcraft.erp.reclamation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;

/**
 * Réclamation d'un employé (stock, vente, matériel, paie…) traitée par l'administrateur :
 * prise en charge, puis résolution ou rejet avec une réponse.
 */
@Entity
@Table(name = "reclamations")
@Getter
@Setter
@NoArgsConstructor
public class Reclamation extends BaseEntity {

    /** N° REC-2026-00001. */
    @Column(nullable = false, unique = true, length = 20)
    private String numero;

    @Column(nullable = false, length = 120)
    private String objet;

    @Column(nullable = false, length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CategorieReclamation categorie;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PrioriteReclamation priorite;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutReclamation statut = StatutReclamation.OUVERTE;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "auteur_id", nullable = false)
    private Utilisateur auteur;

    /** Administrateur qui a pris en charge ou clôturé la réclamation. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "traite_par_id")
    private Utilisateur traitePar;

    /** Réponse de l'administrateur (obligatoire pour résoudre ou rejeter). */
    @Column(length = 2000)
    private String reponse;

    private LocalDateTime datePriseEnCharge;

    private LocalDateTime dateCloture;
}
