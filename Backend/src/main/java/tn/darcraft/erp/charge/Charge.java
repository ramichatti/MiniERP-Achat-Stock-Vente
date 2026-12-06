package tn.darcraft.erp.charge;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Charge de la boutique : facture d'électricité, d'internet, d'eau… saisie par l'administrateur. */
@Entity
@Table(name = "charges", indexes = @Index(name = "idx_charge_date", columnList = "date_charge"))
@Getter
@Setter
@NoArgsConstructor
public class Charge extends BaseEntity {

    /** VARCHAR et non ENUM MySQL : ajouter un type n'oblige pas à modifier la colonne. */
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private TypeCharge type;

    /** Précision libre : « Facture novembre », « Loyer »… (obligatoire pour le type Autre). */
    @Column(length = 120)
    private String libelle;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal montant;

    /** Date de la facture ou du paiement : la charge compte dans ce mois. */
    @Column(name = "date_charge", nullable = false)
    private LocalDate dateCharge;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cree_par_id")
    private Utilisateur creePar;
}
