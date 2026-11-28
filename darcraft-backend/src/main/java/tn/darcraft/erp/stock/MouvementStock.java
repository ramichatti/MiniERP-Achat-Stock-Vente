package tn.darcraft.erp.stock;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;

/** Journal des écritures de stock : entrées (achats) et sorties (ventes). */
@Entity
@Table(name = "mouvements_stock", indexes = {
        @Index(name = "idx_mouvement_date", columnList = "date_mouvement"),
        @Index(name = "idx_mouvement_produit", columnList = "produit_id")
})
@Getter
@Setter
@NoArgsConstructor
public class MouvementStock extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "produit_id", nullable = false)
    private Produit produit;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TypeMouvement type;

    @Column(nullable = false)
    private int quantite;

    @Column(nullable = false)
    private int stockAvant;

    @Column(nullable = false)
    private int stockApres;

    /** Document à l'origine du mouvement : facture de vente FAC-2026-00001 ou d'achat ACH-2026-00001. */
    @Column(length = 40)
    private String referenceDocument;

    @Column(length = 255)
    private String motif;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utilisateur_id")
    private Utilisateur utilisateur;

    @Column(name = "date_mouvement", nullable = false)
    private LocalDateTime dateMouvement;
}
