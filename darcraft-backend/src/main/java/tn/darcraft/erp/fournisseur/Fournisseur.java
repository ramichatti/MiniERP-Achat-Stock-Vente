package tn.darcraft.erp.fournisseur;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/** Fournisseur / atelier artisanal (potiers, tisserandes, dinandiers...). */
@Entity
@Table(name = "fournisseurs")
@Getter
@Setter
@NoArgsConstructor
public class Fournisseur extends BaseEntity {

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 150)
    private String raisonSociale;

    /** Matricule fiscal tunisien, ex : 1234567/A/M/000. */
    @Column(length = 30)
    private String matriculeFiscal;

    @Column(length = 100)
    private String contact;

    @Column(length = 30)
    private String telephone;

    @Column(length = 120)
    private String email;

    @Column(length = 255)
    private String adresse;

    @Column(length = 80)
    private String ville;

    @Column(length = 40)
    private String gouvernorat;

    /** Spécialité artisanale : poterie, tapis, cuivre, bijoux... */
    @Column(length = 100)
    private String specialite;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false)
    private boolean actif = true;
}
