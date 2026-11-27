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

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal prixUnitaireHT;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal tauxTva;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantHT;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantTVA;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantTTC;

    public void calculer() {
        this.montantHT = Montants.ht(prixUnitaireHT, quantite, BigDecimal.ZERO);
        this.montantTVA = Montants.tva(montantHT, tauxTva);
        this.montantTTC = Montants.arrondir(montantHT.add(montantTVA));
    }
}
