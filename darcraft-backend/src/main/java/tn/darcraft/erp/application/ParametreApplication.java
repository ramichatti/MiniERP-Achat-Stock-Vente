package tn.darcraft.erp.application;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/**
 * Paramètres de l'application modifiables par l'administrateur (une seule ligne) :
 * nom, description, logo et coordonnées imprimées sur les factures.
 */
@Entity
@Table(name = "parametres_application")
@Getter
@Setter
@NoArgsConstructor
public class ParametreApplication extends BaseEntity {

    @Column(nullable = false, length = 60)
    private String nom;

    /** Description de la boutique (affichée « Description » : page de connexion, factures). */
    @Column(length = 150)
    private String slogan;

    /** Matricule fiscal de la boutique (1234567/A/M/000). */
    @Column(length = 30)
    private String matriculeFiscal;

    @Column(length = 120)
    private String email;

    @Column(length = 30)
    private String telephone;

    /** Devise d'affichage des montants (code ISO 4217) ; null = TND (valeur par défaut). */
    @Column(length = 3)
    private String devise;

    /** Couleur principale de l'interface (#RRGGBB) ; null = sarcelle (valeur par défaut). */
    @Column(length = 7)
    private String couleur;

    /** Logo personnalisé (PNG redimensionné), null = logo par défaut. */
    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] logo;

    @Column(length = 50)
    private String logoType;
}
