package tn.darcraft.erp.passkey;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;

/**
 * Clé d'accès (passkey WebAuthn) d'un appareil : Face ID, Windows Hello, empreinte.
 * Seule la clé publique est stockée ; le visage ou l'empreinte ne quittent jamais l'appareil.
 */
@Entity
@Table(name = "cles_acces")
@Getter
@Setter
@NoArgsConstructor
public class ClePasskey extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    /** Identifiant de la clé (base64url), envoyé par le navigateur à chaque connexion. */
    @Column(name = "credential_id", nullable = false, unique = true, length = 512)
    private String credentialId;

    /** Données de la clé publique (AttestedCredentialData sérialisées par webauthn4j). */
    @Lob
    @Column(nullable = false, columnDefinition = "BLOB")
    private byte[] donnees;

    /** Compteur de signatures (détection d'une clé clonée). */
    @Column(nullable = false)
    private long compteur;

    @Column(nullable = false)
    private boolean uvInitialise;

    @Column(nullable = false)
    private boolean sauvegardable;

    @Column(nullable = false)
    private boolean sauvegardee;

    /** Nom donné par l'utilisateur (ex. « iPhone de Mohamed », « PC du magasin »). */
    @Column(nullable = false, length = 80)
    private String nom;

    private LocalDateTime derniereUtilisation;
}
