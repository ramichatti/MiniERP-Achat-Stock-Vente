package tn.darcraft.erp.application;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/**
 * Paramètres de l'application modifiables par l'administrateur (une seule ligne) :
 * nom, description, logo et coordonnées imprimées sur les factures.
 */
@Entity
@Table(name = "parametres_application")
@Getter
@Setter
@NoArgsConstructor
public class ParametreApplication extends BaseEntity {

    @Column(nullable = false, length = 60)
    private String nom;

    /** Description de la boutique (affichée « Description » : page de connexion, factures). */
    @Column(length = 150)
    private String slogan;

    /** Matricule fiscal de la boutique (1234567/A/M/000). */
    @Column(length = 30)
    private String matriculeFiscal;

    @Column(length = 120)
    private String email;

    @Column(length = 30)
    private String telephone;

    /** Devise d'affichage des montants (code ISO 4217) ; null = TND (valeur par défaut). */
    @Column(length = 3)
    private String devise;

    /** Couleur principale de l'interface (#RRGGBB) ; null = bleu #0f6cbd (valeur par défaut). */
    @Column(length = 7)
    private String couleur;

    /** Position des menus : HAUT (barre en haut) ou GAUCHE (barre latérale) ; null = GAUCHE (valeur par défaut). */
    @Column(length = 10)
    private String navigation;

    /** Police du texte de l'interface (SEGOE, INTER, POPPINS, ROBOTO, NUNITO, CAIRO) ; null = SEGOE (par défaut). */
    @Column(length = 20)
    private String police;

    /** Style des icônes : CONTOUR (par défaut) ou PLEIN. */
    @Column(length = 10)
    private String icones;

    /** Style de l'interface (toutes les pages) : CLASSIQUE (par défaut), MODERNE ou EPURE. */
    @Column(length = 12)
    private String design;

    /** Modules désactivés, séparés par des virgules (ACHATS, VENTES, STOCK, POWERBI, CHARGES) ; vide = tous actifs. */
    @Column(length = 100)
    private String modulesInactifs;

    /** Logo personnalisé (PNG redimensionné), null = logo par défaut. */
    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] logo;

    @Column(length = 50)
    private String logoType;

    /**
     * Compte d'envoi des emails (code « mot de passe oublié ») et son mot de passe d'application SMTP.
     * null = valeurs de spring.mail.username / spring.mail.password. Jamais renvoyés par l'API publique.
     */
    @Column(name = "mail_adresse", length = 120)
    private String mailAdresse;

    @Column(name = "mail_mot_de_passe", length = 100)
    private String mailMotDePasse;

    /** Alertes par email à l'administrateur : destinataires (séparés par des virgules ; vide = adresse d'envoi). */
    @Column(name = "alertes_destinataires", length = 500)
    private String alertesDestinataires;

    /** Email à chaque casse déclarée (null = oui). */
    @Column(name = "alerte_casse")
    private Boolean alerteCasse;

    /** Email quand un article atteint son seuil ou tombe en rupture (null = oui). */
    @Column(name = "alerte_a_commander")
    private Boolean alerteACommander;
}
