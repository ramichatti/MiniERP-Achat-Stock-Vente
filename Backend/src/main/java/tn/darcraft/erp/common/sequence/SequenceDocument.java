package tn.darcraft.erp.common.sequence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Compteur de numérotation des documents (factures, bons de commande, codes...). */
@Entity
@Table(name = "sequences_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SequenceDocument {

    @Id
    @Column(length = 40)
    private String cle;

    @Column(nullable = false)
    private long valeur;
}
