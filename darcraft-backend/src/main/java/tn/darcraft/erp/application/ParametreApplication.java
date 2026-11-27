package tn.darcraft.erp.application;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/** Paramètres de l'application modifiables par l'administrateur : nom, slogan et logo (une seule ligne). */
@Entity
@Table(name = "parametres_application")
@Getter
@Setter
@NoArgsConstructor
public class ParametreApplication extends BaseEntity {

    @Column(nullable = false, length = 60)
    private String nom;

    @Column(length = 150)
    private String slogan;

    /** Logo personnalisé (PNG redimensionné), null = logo par défaut. */
    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] logo;

    @Column(length = 50)
    private String logoType;
}
