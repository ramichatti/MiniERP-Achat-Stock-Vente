package tn.darcraft.erp.vente;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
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
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Vente au comptoir de la boutique (facture). Toute vente enregistrée est validée : le stock est déduit immédiatement. */
@Entity
@Table(name = "ventes", indexes = @Index(name = "idx_vente_date", columnList = "date_vente"))
@Getter
@Setter
@NoArgsConstructor
public class Vente extends BaseEntity {

    @Column(nullable = false, unique = true, length = 30)
    private String numero;

    @Column(name = "date_vente", nullable = false)
    private LocalDateTime dateVente;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ModePaiement modePaiement = ModePaiement.ESPECES;

    /** Total HT net (après réductions). */
    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalHT = BigDecimal.ZERO;

    /** Montant total des réductions accordées (HT). */
    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalRemise = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalTVA = BigDecimal.ZERO;

    /** Droit de timbre fiscal tunisien sur facture. */
    @Column(nullable = false, precision = 8, scale = 3)
    private BigDecimal timbreFiscal = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal totalTTC = BigDecimal.ZERO;

    @Column(length = 500)
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendeur_id")
    private Utilisateur vendeur;

    @OneToMany(mappedBy = "vente", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<LigneVente> lignes = new ArrayList<>();

    public void ajouterLigne(LigneVente ligne) {
        ligne.setVente(this);
        lignes.add(ligne);
    }

    public void recalculerTotaux(BigDecimal timbre) {
        BigDecimal ht = BigDecimal.ZERO;
        BigDecimal remise = BigDecimal.ZERO;
        BigDecimal tva = BigDecimal.ZERO;
        for (LigneVente l : lignes) {
            ht = ht.add(l.getMontantHT());
            remise = remise.add(l.getMontantRemise());
            tva = tva.add(l.getMontantTVA());
        }
        this.totalHT = Montants.arrondir(ht);
        this.totalRemise = Montants.arrondir(remise);
        this.totalTVA = Montants.arrondir(tva);
        this.timbreFiscal = Montants.arrondir(timbre);
        this.totalTTC = Montants.arrondir(ht.add(tva).add(Montants.nz(timbre)));
    }
}
