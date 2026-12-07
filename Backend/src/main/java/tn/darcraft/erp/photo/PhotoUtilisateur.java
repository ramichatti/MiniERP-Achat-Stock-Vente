package tn.darcraft.erp.photo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Photo de profil d'un utilisateur (JPEG carré 512 px), dans sa propre table pour ne pas alourdir la table utilisateurs. */
@Entity
@Table(name = "photos_utilisateurs")
@Getter
@Setter
@NoArgsConstructor
public class PhotoUtilisateur {

    /** Même identifiant que l'utilisateur. */
    @Id
    private Long utilisateurId;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] donnees;

    @Column(nullable = false, length = 50)
    private String type;
}
