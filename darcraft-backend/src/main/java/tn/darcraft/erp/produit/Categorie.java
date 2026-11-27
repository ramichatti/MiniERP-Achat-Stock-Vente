package tn.darcraft.erp.produit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/** Famille de produits artisanaux : poterie, tapis, cuivre, bijoux... */
@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
public class Categorie extends BaseEntity {

    @Column(nullable = false, unique = true, length = 80)
    private String nom;

    @Column(length = 255)
    private String description;

    public Categorie(String nom, String description) {
        this.nom = nom;
        this.description = description;
    }
}
