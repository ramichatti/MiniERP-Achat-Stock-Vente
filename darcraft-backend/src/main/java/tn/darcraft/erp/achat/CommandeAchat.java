package tn.darcraft.erp.achat;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** Bon de commande fournisseur (module Achats). */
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

    @Column(nullable = false)
    private LocalDate dateCommande;

    private LocalDate dateLivraisonPrevue;

    private LocalDateTime dateReception;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutCommandeAchat statut = StatutCommandeAchat.BROUILLON;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalHT = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalTVA = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalTTC = BigDecimal.ZERO;

    @Column(length = 500)
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cree_par_id")
    private Utilisateur creePar;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receptionne_par_id")
    private Utilisateur receptionnePar;

    @OneToMany(mappedBy = "commande", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<LigneCommandeAchat> lignes = new ArrayList<>();

    public void ajouterLigne(LigneCommandeAchat ligne) {
        ligne.setCommande(this);
        lignes.add(ligne);
    }

    public void recalculerTotaux() {
        BigDecimal ht = BigDecimal.ZERO;
        BigDecimal tva = BigDecimal.ZERO;
        for (LigneCommandeAchat l : lignes) {
            ht = ht.add(l.getMontantHT());
            tva = tva.add(l.getMontantTVA());
        }
        this.totalHT = Montants.arrondir(ht);
        this.totalTVA = Montants.arrondir(tva);
        this.totalTTC = Montants.arrondir(ht.add(tva));
    }
}
