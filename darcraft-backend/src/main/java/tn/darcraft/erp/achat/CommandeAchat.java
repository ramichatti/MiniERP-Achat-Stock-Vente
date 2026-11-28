package tn.darcraft.erp.achat;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.fournisseur.Fournisseur;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Facture d'achat fournisseur. Comme une vente, tout achat enregistré est réceptionné immédiatement :
 * le stock est augmenté et le coût moyen (CMUP) recalculé. Pas de statut.
 */
@Entity
@Table(name = "commandes_achat")
@Getter
@Setter
@NoArgsConstructor
public class CommandeAchat extends BaseEntity {

    @Column(nullable = false, unique = true, length = 30)
    private String numero;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fournisseur_id", nullable = false)
    private Fournisseur fournisseur;

    /** Date d'achat (date de la facture fournisseur). */
    @Column(name = "date_commande", nullable = false)
    private LocalDate dateAchat;

    /** Date et heure de l'entrée en stock. */
    private LocalDateTime dateReception;

    /** Total des réductions obtenues sur les lignes. */
    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalRemise = BigDecimal.ZERO;

    /** Montant total = somme des montants de ligne. */
    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal montantTotal = BigDecimal.ZERO;

    @Column(length = 500)
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cree_par_id")
    private Utilisateur creePar;

    @OneToMany(mappedBy = "commande", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<LigneCommandeAchat> lignes = new ArrayList<>();

    public void ajouterLigne(LigneCommandeAchat ligne) {
        ligne.setCommande(this);
        lignes.add(ligne);
    }

    public void recalculerTotaux() {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal remise = BigDecimal.ZERO;
        for (LigneCommandeAchat l : lignes) {
            total = total.add(l.getMontantLigne());
            remise = remise.add(l.getReduction());
        }
        this.montantTotal = Montants.arrondir(total);
        this.totalRemise = Montants.arrondir(remise);
    }
}
