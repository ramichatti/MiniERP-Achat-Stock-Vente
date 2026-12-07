package tn.darcraft.erp.utilisateur;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import tn.darcraft.erp.common.BaseEntity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "utilisateurs")
@Getter
@Setter
@NoArgsConstructor
public class Utilisateur extends BaseEntity {

    @Column(nullable = false, length = 60)
    private String nom;

    @Column(nullable = false, length = 60)
    private String prenom;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.EMPLOYE;

    @Column(length = 30)
    private String telephone;

    @Column(nullable = false)
    private boolean actif = true;

    private LocalDateTime derniereConnexion;

    /**
     * Taux de commission (%) fixé par l'administrateur.
     * Salaire du mois = (prix de vente − prix vendeur) × quantité × taux, sur les ventes de l'utilisateur.
     */
    @ColumnDefault("0")
    @Column(name = "taux_commission", nullable = false, precision = 5, scale = 2)
    private BigDecimal tauxCommission = BigDecimal.ZERO;

    /** L'employé voit sa commission (%) et son montant du mois dans la barre du haut (réglé par l'administrateur). */
    @ColumnDefault("1")
    @Column(name = "afficher_commission", nullable = false)
    private boolean afficherCommission = true;

    /**
     * Mot de passe oublié : empreinte SHA-256 du code à 6 chiffres envoyé par email (le code lui-même
     * n'est jamais stocké), sa date d'expiration et le nombre de codes faux saisis.
     * Effacés dès que le mot de passe est réinitialisé.
     */
    @Column(name = "reinitialisation_jeton", length = 64)
    private String reinitialisationJeton;

    @Column(name = "reinitialisation_expiration")
    private LocalDateTime reinitialisationExpiration;

    @ColumnDefault("0")
    @Column(name = "reinitialisation_essais", nullable = false)
    private int reinitialisationEssais;

    /** Version de la photo de profil (horodatage de l'envoi), null = pas de photo (avatar par défaut). */
    @Column(name = "photo_version")
    private Long photoVersion;

    public String getNomComplet() {
        return prenom + " " + nom;
    }
}
