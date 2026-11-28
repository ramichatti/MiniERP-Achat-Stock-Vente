package tn.darcraft.erp.achat;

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
import java.math.RoundingMode;

/** Ligne d'achat : montant de ligne = prix unitaire x quantité - réduction (pas de TVA). */
@Entity
@Table(name = "lignes_commande_achat")
@Getter
@Setter
@NoArgsConstructor
public class LigneCommandeAchat extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "commande_id", nullable = false)
    private CommandeAchat commande;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "produit_id", nullable = false)
    private Produit produit;

    @Column(nullable = false)
    private int quantite;

    /** Prix unitaire payé au fournisseur. */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal prixUnitaire;

    /** Réduction en dinars sur le total de la ligne. */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal reduction = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantLigne;

    public void calculer() {
        this.montantLigne = Montants.montantApresReduction(prixUnitaire, quantite, reduction);
    }

    /** Coût unitaire réel après réduction (utilisé pour le CMUP). */
    public BigDecimal getCoutUnitaireNet() {
        return quantite <= 0 ? BigDecimal.ZERO
                : montantLigne.divide(BigDecimal.valueOf(quantite), Montants.ECHELLE, RoundingMode.HALF_UP);
    }
}
