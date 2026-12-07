package tn.darcraft.erp.application;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.darcraft.erp.application.dto.ApplicationRequest;
import tn.darcraft.erp.application.dto.ApplicationResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.config.SocieteProperties;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.Image;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.ZoneId;
import java.util.Locale;

/** Gestion de l'identité de l'application : nom, description, logo, coordonnées, devise, couleur et navigation (Administration). */
@Service
@RequiredArgsConstructor
@Transactional
public class ApplicationService {

    /** Taille maximale (côté le plus long) du logo stocké. */
    private static final int TAILLE_LOGO = 384;

    /** Devise d'affichage par défaut : dinar tunisien. */
    public static final String DEVISE_PAR_DEFAUT = "TND";

    /** Couleur principale par défaut : bleu. */
    public static final String COULEUR_PAR_DEFAUT = "#0f6cbd";

    /** Position des menus par défaut : barre latérale (HAUT = barre en haut). */
    public static final String NAVIGATION_PAR_DEFAUT = "GAUCHE";
    public static final String POLICE_PAR_DEFAUT = "SEGOE";
    public static final String ICONES_PAR_DEFAUT = "CONTOUR";
    public static final String DESIGN_PAR_DEFAUT = "CLASSIQUE";

    private final ParametreApplicationRepository repository;
    private final SocieteProperties societe;

    /** Modules désactivés, gardés en mémoire : lus à chaque requête par ModuleInterceptor. */
    private volatile java.util.Set<String> modulesInactifs;

    // Appelé à chaque requête : pas de transaction quand la liste est déjà en mémoire
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.SUPPORTS)
    public boolean moduleActif(String module) {
        java.util.Set<String> inactifs = modulesInactifs;
        if (inactifs == null) {
            inactifs = java.util.Set.copyOf(Modules.lire(parametres().getModulesInactifs()));
            modulesInactifs = inactifs;
        }
        return !inactifs.contains(module);
    }

    /** Active ou désactive les modules (Paramètres de l'application > Modules). */
    public ApplicationResponse changerModules(java.util.List<String> inactifs) {
        ParametreApplication p = parametres();
        java.util.List<String> propres = Modules.valider(inactifs);
        p.setModulesInactifs(propres.isEmpty() ? null : String.join(",", propres));
        ApplicationResponse r = versReponse(repository.saveAndFlush(p));
        modulesInactifs = java.util.Set.copyOf(propres);
        return r;
    }

    public ApplicationResponse lire() {
        return versReponse(parametres());
    }

    public ApplicationResponse modifier(ApplicationRequest request) {
        ParametreApplication p = parametres();
        p.setNom(request.nom().trim());
        p.setSlogan(Textes.normaliser(request.slogan()));
        p.setMatriculeFiscal(majuscules(Textes.normaliser(request.matriculeFiscal())));
        p.setEmail(Textes.normaliser(request.email()));
        p.setTelephone(Textes.normaliser(request.telephone()));
        String devise = Textes.normaliser(request.devise());
        p.setDevise(devise == null ? DEVISE_PAR_DEFAUT : devise);
        String couleur = Textes.normaliser(request.couleur());
        p.setCouleur(couleur == null ? COULEUR_PAR_DEFAUT : couleur.toLowerCase(Locale.ROOT));
        String navigation = Textes.normaliser(request.navigation());
        p.setNavigation(navigation == null ? NAVIGATION_PAR_DEFAUT : navigation);
        String police = Textes.normaliser(request.police());
        p.setPolice(police == null ? POLICE_PAR_DEFAUT : police);
        String icones = Textes.normaliser(request.icones());
        p.setIcones(icones == null ? ICONES_PAR_DEFAUT : icones);
        String design = Textes.normaliser(request.design());
        p.setDesign(design == null ? DESIGN_PAR_DEFAUT : design);
        return versReponse(repository.saveAndFlush(p));
    }

    /** Importe un logo (PNG, JPEG, GIF) : il est redimensionné et stocké en PNG (transparence conservée). */
    public ApplicationResponse changerLogo(MultipartFile fichier) {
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
        ParametreApplication p = parametres();
        p.setLogo(redimensionner(source));
        p.setLogoType("image/png");
        return versReponse(repository.saveAndFlush(p));
    }

    public ApplicationResponse supprimerLogo() {
        ParametreApplication p = parametres();
        p.setLogo(null);
        p.setLogoType(null);
        return versReponse(repository.saveAndFlush(p));
    }

    @Transactional(readOnly = true)
    public ParametreApplication logo() {
        ParametreApplication p = repository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new NotFoundException("Aucun logo personnalisé"));
        if (p.getLogo() == null) {
            throw new NotFoundException("Aucun logo personnalisé");
        }
        return p;
    }

    /** Ligne unique des paramètres, créée avec les valeurs de application.properties au premier accès. */
    public ParametreApplication parametres() {
        return repository.findFirstByOrderByIdAsc().map(p -> {
            // Ancien nom par défaut : remplacé par le nouveau nom par défaut.
            if ("Boutique Name".equals(p.getNom())) {
                p.setNom("Entreprise Name");
                return repository.saveAndFlush(p);
            }
            return p;
        }).orElseGet(() -> {
            ParametreApplication p = new ParametreApplication();
            p.setNom(societe.nom() != null ? societe.nom() : "Entreprise Name");
            p.setSlogan(societe.slogan());
            p.setMatriculeFiscal(societe.matriculeFiscal());
            p.setEmail(societe.email());
            p.setTelephone(societe.telephone());
            p.setDevise(DEVISE_PAR_DEFAUT);
            p.setCouleur(COULEUR_PAR_DEFAUT);
            p.setNavigation(NAVIGATION_PAR_DEFAUT);
            return repository.saveAndFlush(p);
        });
    }

    private ApplicationResponse versReponse(ParametreApplication p) {
        long version = p.getUpdatedAt() == null ? 0
                : p.getUpdatedAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        String devise = p.getDevise() == null ? DEVISE_PAR_DEFAUT : p.getDevise();
        String couleur = p.getCouleur() == null ? COULEUR_PAR_DEFAUT : p.getCouleur();
        String navigation = p.getNavigation() == null ? NAVIGATION_PAR_DEFAUT : p.getNavigation();
        String police = p.getPolice() == null ? POLICE_PAR_DEFAUT : p.getPolice();
        String icones = p.getIcones() == null ? ICONES_PAR_DEFAUT : p.getIcones();
        String design = p.getDesign() == null ? DESIGN_PAR_DEFAUT : p.getDesign();
        return new ApplicationResponse(p.getNom(), p.getSlogan(), p.getLogo() != null, version, devise, couleur,
                navigation, police, icones, design, Modules.lire(p.getModulesInactifs()));
    }

    private static String majuscules(String texte) {
        return texte == null ? null : texte.toUpperCase();
    }

    private static byte[] redimensionner(BufferedImage source) {
        int w = source.getWidth();
        int h = source.getHeight();
        double ratio = Math.min(1.0, (double) TAILLE_LOGO / Math.max(w, h));
        int nw = Math.max(1, (int) Math.round(w * ratio));
        int nh = Math.max(1, (int) Math.round(h * ratio));
        BufferedImage cible = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = cible.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        Image lisse = ratio < 1.0 ? source.getScaledInstance(nw, nh, Image.SCALE_SMOOTH) : source;
        g.drawImage(lisse, 0, 0, nw, nh, null);
        g.dispose();
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(cible, "png", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new BusinessException("Impossible de traiter l'image");
        }
    }
}
