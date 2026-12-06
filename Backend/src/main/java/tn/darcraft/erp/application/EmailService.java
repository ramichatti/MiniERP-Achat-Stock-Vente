package tn.darcraft.erp.application;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.application.dto.EmailEnvoiRequest;
import tn.darcraft.erp.application.dto.EmailEnvoiResponse;
import tn.darcraft.erp.common.exception.BusinessException;

import java.nio.charset.StandardCharsets;
import java.util.Properties;

/**
 * Envoi des emails de l'application (code « mot de passe oublié », email de test).
 * Le compte d'envoi se règle dans Paramètres de l'application ; à défaut, spring.mail.username / password
 * (fichier local config/application.properties ou variables MAIL_USERNAME / MAIL_PASSWORD).
 */
@Slf4j
@Service
@Transactional
public class EmailService {

    private final ApplicationService applicationService;
    private final String hote;
    private final int port;
    private final String adresseParDefaut;
    private final String motDePasseParDefaut;

    public EmailService(ApplicationService applicationService,
                        @Value("${spring.mail.host:smtp.gmail.com}") String hote,
                        @Value("${spring.mail.port:587}") int port,
                        @Value("${spring.mail.username:}") String adresseParDefaut,
                        @Value("${spring.mail.password:}") String motDePasseParDefaut) {
        this.applicationService = applicationService;
        this.hote = hote;
        this.port = port;
        this.adresseParDefaut = adresseParDefaut;
        this.motDePasseParDefaut = motDePasseParDefaut;
    }

    /** Compte d'envoi actuel (le mot de passe n'est jamais renvoyé, seulement s'il est défini). */
    @Transactional(readOnly = true)
    public EmailEnvoiResponse lire() {
        String adresse = adresse();
        return new EmailEnvoiResponse(adresse, !motDePasse().isEmpty(), !adresse.isEmpty() && !motDePasse().isEmpty());
    }

    /** Nouveau compte d'envoi ; mot de passe vide = garder l'actuel. */
    public EmailEnvoiResponse modifier(EmailEnvoiRequest request) {
        ParametreApplication p = applicationService.parametres();
        p.setMailAdresse(request.adresse().trim());
        if (request.motDePasse() != null && !request.motDePasse().isBlank()) {
            p.setMailMotDePasse(sansEspaces(request.motDePasse()));
        }
        log.info("Compte d'envoi des emails modifié : {}", p.getMailAdresse());
        return lire();
    }

    public boolean estConfigure() {
        return !adresse().isEmpty() && !motDePasse().isEmpty();
    }

    /** Adresse d'envoi actuelle (vide si non configurée). */
    @Transactional(readOnly = true)
    public String adresseEnvoi() {
        return adresse();
    }

    /** Envoie un email HTML depuis le compte d'envoi. */
    @Transactional(readOnly = true, noRollbackFor = BusinessException.class)
    public void envoyer(String destinataire, String sujet, String html) {
        envoyer(new String[] {destinataire}, sujet, html);
    }

    /** Envoie un email HTML à plusieurs destinataires depuis le compte d'envoi. */
    @Transactional(readOnly = true, noRollbackFor = BusinessException.class)
    public void envoyer(String[] destinataires, String sujet, String html) {
        String destinataire = String.join(", ", destinataires);
        if (!estConfigure()) {
            throw new BusinessException("L'email d'envoi n'est pas configuré (Paramètres de l'application)");
        }
        JavaMailSenderImpl envoi = new JavaMailSenderImpl();
        envoi.setHost(hote);
        envoi.setPort(port);
        envoi.setUsername(adresse());
        envoi.setPassword(motDePasse());
        envoi.setDefaultEncoding(StandardCharsets.UTF_8.name());
        Properties props = envoi.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.connectiontimeout", "20000");
        props.put("mail.smtp.timeout", "20000");
        props.put("mail.smtp.writetimeout", "20000");
        try {
            MimeMessage message = envoi.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(adresse(), applicationService.lire().nom());
            helper.setTo(destinataires);
            helper.setSubject(sujet);
            helper.setText(html, true);
            envoi.send(message);
            log.info("Email « {} » envoyé à {}", sujet, destinataire);
        } catch (Exception e) {
            log.error("Échec de l'envoi de l'email à {} : {}", destinataire, e.getMessage());
            throw new BusinessException("L'email n'a pas pu être envoyé. Vérifiez l'email d'envoi dans les paramètres.");
        }
    }

    private String adresse() {
        String a = applicationService.parametres().getMailAdresse();
        return a != null && !a.isBlank() ? a.trim() : adresseParDefaut.trim();
    }

    /** Mot de passe d'application enregistré, affiché à l'administrateur après confirmation de son mot de passe. */
    @Transactional(readOnly = true)
    public String motDePasseEnClair() {
        String m = motDePasse() == null ? "" : motDePasse();
        log.info("Mot de passe d'application de l'email d'envoi affiché à l'administrateur");
        return m;
    }

    private String motDePasse() {
        String m = applicationService.parametres().getMailMotDePasse();
        return m != null && !m.isBlank() ? m : sansEspaces(motDePasseParDefaut);
    }

    /** Les mots de passe d'application Gmail s'affichent par groupes de 4 : les espaces ne comptent pas. */
    private static String sansEspaces(String s) {
        return s == null ? "" : s.replaceAll("\\s+", "");
    }
}
