package tn.darcraft.erp.produit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/** Sous-catégorie d'une catégorie d'articles : Poterie › Plats, Poterie › Vases... */
@Entity
@Table(name = "sous_categories",
        uniqueConstraints = @UniqueConstraint(name = "uk_sous_categorie_nom", columnNames = {"categorie_id", "nom"}))
@Getter
@Setter
@NoArgsConstructor
public class SousCategorie extends BaseEntity {

    @Column(nullable = false, length = 80)
    private String nom;

    @Column(length = 255)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categorie_id", nullable = false)
    private Categorie categorie;

    public SousCategorie(Categorie categorie, String nom, String description) {
        this.categorie = categorie;
        this.nom = nom;
        this.description = description;
    }
}
