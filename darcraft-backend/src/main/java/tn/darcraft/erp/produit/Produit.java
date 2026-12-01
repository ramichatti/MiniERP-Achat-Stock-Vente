package tn.darcraft.erp.produit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.fournisseur.Fournisseur;

import java.math.BigDecimal;

/** Article artisanal vendu en boutique. Le stock n'est modifié que via les mouvements de stock. */
@Entity
@Table(name = "produits")
@Getter
@Setter
@NoArgsConstructor
public class Produit extends BaseEntity {

    @Column(nullable = false, unique = true, length = 30)
    private String reference;

    @Column(nullable = false, length = 150)
    private String designation;

    /** Code-barres EAN-13 (13 chiffres), unique ; attribué automatiquement s'il n'est pas saisi. */
    @Column(name = "code_barres", length = 13, unique = true)
    private String codeBarres;

    @Column(length = 1000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categorie_id", nullable = false)
    private Categorie categorie;

    /** Sous-catégorie (facultative), toujours rattachée à la catégorie de l'article. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sous_categorie_id")
    private SousCategorie sousCategorie;

    /** Fournisseur principal (atelier d'origine). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fournisseur_id")
    private Fournisseur fournisseur;

    /** Région artisanale d'origine : Nabeul, Kairouan, Djerba, Sejnane... */
    @Column(length = 80)
    private String origine;

    /** Matière principale : argile, laine, cuivre, argent, bois d'olivier... */
    @Column(length = 80)
    private String matiere;

    /** Couleur de l'article : bleu, rouge et or, naturel... */
    @Column(length = 50)
    private String couleur;

    /** Design / motif : berbère, fleuri, géométrique, poisson... */
    @Column(length = 80)
    private String design;

    @Column(nullable = false, length = 20)
    private String unite = "Pièce";

    /** Prix d'achat HT = coût moyen unitaire pondéré (CMUP), mis à jour à chaque réception. */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal prixAchatHT = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal prixVenteHT = BigDecimal.ZERO;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal tauxTva = new BigDecimal("19.00");

    @Column(nullable = false)
    private int quantiteStock = 0;

    /** Seuil de quantité saisi par l'utilisateur : stock à surveiller quand il descend à ce niveau. */
    @Column(name = "seuil_quantite", nullable = false)
    private int seuilQuantite = 0;

    @Column(nullable = false)
    private boolean actif = true;

    /** Verrou optimiste : évite les incohérences de stock en cas d'accès concurrents. */
    @Version
    private Long version;

    public BigDecimal getPrixVenteTTC() {
        return Montants.ttc(prixVenteHT, tauxTva);
    }

    /** Deux états seulement : « Disponible » (stock > 0) ou « Rupture » (stock à 0). */
    public boolean isEnRupture() {
        return quantiteStock <= 0;
    }
}
