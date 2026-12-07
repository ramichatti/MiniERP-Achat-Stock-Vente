package tn.darcraft.erp.photo;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;
import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.Image;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

/** Photo de profil : chaque utilisateur change ou retire la sienne ; tout utilisateur connecté peut l'afficher. */
@Service
@RequiredArgsConstructor
@Transactional
public class PhotoService {

    /** Côté de la photo stockée (carrée, nette sur écran haute densité). */
    private static final int TAILLE = 512;

    private final PhotoUtilisateurRepository repository;
    private final UtilisateurRepository utilisateurs;
    private final CurrentUserService currentUserService;

    public UtilisateurResponse changer(MultipartFile fichier) {
        if (fichier == null || fichier.isEmpty()) {
            throw new BusinessException("Aucun fichier reçu");
        }
        BufferedImage source;
        try {
            source = ImageIO.read(fichier.getInputStream());
        } catch (IOException e) {
            source = null;
        }
        if (source == null) {
            throw new BusinessException("Format d'image non pris en charge : utilisez un fichier PNG, JPEG ou GIF");
        }
        Utilisateur u = currentUserService.get();
        PhotoUtilisateur photo = repository.findById(u.getId()).orElseGet(PhotoUtilisateur::new);
        photo.setUtilisateurId(u.getId());
        photo.setDonnees(carreJpeg(source));
        photo.setType("image/jpeg");
        repository.save(photo);
        // Nouvelle version : les navigateurs rechargent la photo au lieu de garder l'ancienne en cache
        u.setPhotoVersion(System.currentTimeMillis());
        return UtilisateurResponse.from(utilisateurs.saveAndFlush(u));
    }

    public UtilisateurResponse supprimer() {
        Utilisateur u = currentUserService.get();
        repository.deleteById(u.getId());
        u.setPhotoVersion(null);
        return UtilisateurResponse.from(utilisateurs.saveAndFlush(u));
    }

    @Transactional(readOnly = true)
    public PhotoUtilisateur lire(Long utilisateurId) {
        return repository.findById(utilisateurId).orElseThrow(() -> new NotFoundException("Aucune photo de profil"));
    }

    /** Recadre au centre en carré, redimensionne en 512 × 512 et encode en JPEG (fond blanc sous la transparence). */
    private static byte[] carreJpeg(BufferedImage source) {
        int cote = Math.min(source.getWidth(), source.getHeight());
        int x = (source.getWidth() - cote) / 2;
        int y = (source.getHeight() - cote) / 2;
        BufferedImage carre = source.getSubimage(x, y, cote, cote);
        int taille = Math.min(TAILLE, cote);
        BufferedImage cible = new BufferedImage(taille, taille, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = cible.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, taille, taille);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        Image lisse = taille < cote ? carre.getScaledInstance(taille, taille, Image.SCALE_SMOOTH) : carre;
        g.drawImage(lisse, 0, 0, taille, taille, null);
        g.dispose();
        try (ByteArrayOutputStream out = new ByteArrayOutputStream();
             ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
            ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(0.9f);
            writer.setOutput(ios);
            writer.write(null, new IIOImage(cible, null, null), param);
            writer.dispose();
            ios.flush();
            return out.toByteArray();
        } catch (IOException e) {
            throw new BusinessException("Impossible de traiter l'image");
        }
    }
}
