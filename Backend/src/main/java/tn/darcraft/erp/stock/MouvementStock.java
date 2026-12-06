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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;

/** Journal des écritures de stock : entrées (achats) et sorties (ventes, casse). */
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

    /**
     * VARCHAR et non ENUM MySQL : un nouveau type d'écriture (ex. SORTIE_CASSE) n'oblige pas à modifier la colonne.
     * Sur une ancienne base (colonne ENUM), Hibernate (ddl-auto=update) la convertit au démarrage.
     */
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private TypeMouvement type;

    @Column(nullable = false)
    private int quantite;

    @Column(nullable = false)
    private int stockAvant;

    @Column(nullable = false)
    private int stockApres;

    /** Document à l'origine du mouvement : facture de vente FAC-2026-00001, d'achat ACH-2026-00001 ou casse CAS-2026-00001. */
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
