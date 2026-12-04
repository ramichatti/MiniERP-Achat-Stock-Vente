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

    public String getNomComplet() {
        return prenom + " " + nom;
    }
}
