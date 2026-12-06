package tn.darcraft.erp.vente;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.produit.Produit;

import java.math.BigDecimal;

/**
 * Ligne de vente au comptoir. Les prix sont TTC (TVA incluse, comme le prix affiché en boutique) :
 * montant de ligne = prix unitaire x quantité (pas de réduction sur les ventes).
 * La part HT / TVA est déduite pour les statistiques.
 */
@Entity
@Table(name = "lignes_vente")
@Getter
@Setter
@NoArgsConstructor
public class LigneVente extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vente_id", nullable = false)
    private Vente vente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "produit_id", nullable = false)
    private Produit produit;

    /** Copie de la désignation au moment de la vente (historique fidèle de la facture). */
    @Column(nullable = false, length = 150)
    private String designation;

    @Column(nullable = false, length = 30)
    private String reference;

    @Column(nullable = false)
    private int quantite;

    /** Prix unitaire TTC (TVA incluse). */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal prixUnitaire;

    /**
     * Copie du prix vendeur (TTC) de l'article au moment de la vente : base du salaire du vendeur,
     * (prix unitaire − prix vendeur) × quantité × taux de commission. Null pour les ventes plus anciennes.
     */
    @Column(precision = 12, scale = 3)
    private BigDecimal prixVendeur;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal tauxTva;

    /** Montant de ligne (TTC) = prix unitaire x quantité. */
    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantTTC;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantHT;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantTVA;

    public void calculer() {
        this.montantTTC = Montants.brut(prixUnitaire, quantite);
        this.montantHT = Montants.htDepuisTtc(montantTTC, tauxTva);
        this.montantTVA = Montants.arrondir(montantTTC.subtract(montantHT));
    }
}
