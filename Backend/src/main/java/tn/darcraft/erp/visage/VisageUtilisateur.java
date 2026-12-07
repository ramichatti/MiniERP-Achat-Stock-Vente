package tn.darcraft.erp.visage;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.utilisateur.Utilisateur;

/**
 * Visage enregistré pour la connexion par Face ID (caméra) : uniquement des signatures numériques
 * (128 nombres par prise de vue, calculées dans le navigateur), jamais de photo.
 */
@Entity
@Table(name = "visages_utilisateurs")
@Getter
@Setter
@NoArgsConstructor
public class VisageUtilisateur extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false, unique = true)
    private Utilisateur utilisateur;

    /** Signatures séparées par « ; », nombres séparés par « , ». */
    @Lob
    @Column(nullable = false, columnDefinition = "TEXT")
    private String signatures;

    @Column(nullable = false)
    private int nombre;
}
