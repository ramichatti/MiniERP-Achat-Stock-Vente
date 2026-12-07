package tn.darcraft.erp.sauvegarde;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Sauvegardes de la base MySQL : fichiers .sql produits par mysqldump dans un dossier du serveur
 * (« sauvegardes/ » à la racine du projet par défaut, ignoré par git).
 */
@Service
public class SauvegardeService {

    private static final Logger log = LoggerFactory.getLogger(SauvegardeService.class);
    /** Nom de fichier accepté : pas de chemin, extension .sql (empêche de sortir du dossier). */
    private static final Pattern NOM_VALIDE = Pattern.compile("^[A-Za-z0-9._-]{1,120}\\.sql$");
    private static final Pattern URL_MYSQL = Pattern.compile("^jdbc:mysql://([^:/?]+)(?::(\\d+))?/([^?]+)");
    private static final DateTimeFormatter HORODATAGE = DateTimeFormatter.ofPattern("yyyy-MM-dd_HHmmss");

    private final Path dossier;
    private final String mysqldump;
    private final String url;
    private final String utilisateur;
    private final String motDePasse;

    public SauvegardeService(@Value("${app.sauvegarde.dossier:../sauvegardes}") String dossier,
                             @Value("${app.sauvegarde.mysqldump:}") String mysqldump,
                             @Value("${spring.datasource.url}") String url,
                             @Value("${spring.datasource.username}") String utilisateur,
                             @Value("${spring.datasource.password:}") String motDePasse) {
        this.dossier = Path.of(dossier).toAbsolutePath().normalize();
        this.mysqldump = mysqldump;
        this.url = url;
        this.utilisateur = utilisateur;
        this.motDePasse = motDePasse;
    }

    /** Sauvegardes du dossier, la plus récente d'abord. */
    public List<SauvegardeResponse> lister() {
        if (!Files.isDirectory(dossier)) {
            return List.of();
        }
        try (Stream<Path> fichiers = Files.list(dossier)) {
            return fichiers
                    .filter(f -> Files.isRegularFile(f) && NOM_VALIDE.matcher(f.getFileName().toString()).matches())
                    .map(this::decrire)
                    .sorted(Comparator.comparing(SauvegardeResponse::date).reversed())
                    .toList();
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Impossible de lire le dossier des sauvegardes.");
        }
    }

    /** Produit une nouvelle sauvegarde complète de la base avec mysqldump. */
    public SauvegardeResponse creer() {
        Matcher m = URL_MYSQL.matcher(url);
        if (!m.find()) {
            throw new BusinessException("La sauvegarde n'est possible qu'avec une base MySQL.");
        }
        String hote = m.group(1);
        String port = m.group(2) != null ? m.group(2) : "3306";
        String base = m.group(3);

        Path fichier;
        try {
            Files.createDirectories(dossier);
            fichier = dossier.resolve(base + "-" + LocalDateTime.now().format(HORODATAGE) + ".sql");
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Impossible de créer le dossier des sauvegardes.");
        }

        List<String> commande = new ArrayList<>(List.of(executable(),
                "--host=" + hote, "--port=" + port, "--user=" + utilisateur,
                "--single-transaction", "--routines", "--triggers", "--add-drop-table",
                "--default-character-set=utf8mb4", "--result-file=" + fichier, base));
        ProcessBuilder pb = new ProcessBuilder(commande).redirectErrorStream(true);
        // Mot de passe transmis par variable d'environnement : jamais visible dans la liste des processus
        pb.environment().put("MYSQL_PWD", motDePasse == null ? "" : motDePasse);
        try {
            Process p = pb.start();
            String sortie = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
            if (!p.waitFor(2, TimeUnit.MINUTES)) {
                p.destroyForcibly();
                throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "La sauvegarde a pris trop de temps.");
            }
            if (p.exitValue() != 0 || !Files.exists(fichier) || Files.size(fichier) == 0) {
                Files.deleteIfExists(fichier);
                log.warn("mysqldump a échoué (code {}) : {}", p.exitValue(), sortie);
                throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "La sauvegarde a échoué : {0}",
                        sortie.isEmpty() ? "mysqldump" : sortie.lines().findFirst().orElse(""));
            }
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "mysqldump est introuvable. Renseignez app.sauvegarde.mysqldump (ex : C:/xampp/mysql/bin/mysqldump.exe).");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "La sauvegarde a été interrompue.");
        }
        log.info("Sauvegarde de la base créée : {}", fichier.getFileName());
        return decrire(fichier);
    }

    /** Chemin d'une sauvegarde existante (téléchargement). */
    public Path fichier(String nom) {
        if (nom == null || !NOM_VALIDE.matcher(nom).matches()) {
            throw new NotFoundException("Sauvegarde introuvable : {0}", String.valueOf(nom));
        }
        Path f = dossier.resolve(nom).normalize();
        if (!f.getParent().equals(dossier) || !Files.isRegularFile(f)) {
            throw new NotFoundException("Sauvegarde introuvable : {0}", nom);
        }
        return f;
    }

    public void supprimer(String nom) {
        try {
            Files.delete(fichier(nom));
            log.info("Sauvegarde supprimée : {}", nom);
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Impossible de supprimer la sauvegarde.");
        }
    }

    /** mysqldump configuré, sinon celui de XAMPP s'il existe, sinon celui du PATH. */
    private String executable() {
        if (mysqldump != null && !mysqldump.isBlank()) {
            return mysqldump;
        }
        Path xampp = Path.of("C:/xampp/mysql/bin/mysqldump.exe");
        return Files.isRegularFile(xampp) ? xampp.toString() : "mysqldump";
    }

    private SauvegardeResponse decrire(Path f) {
        try {
            BasicFileAttributes a = Files.readAttributes(f, BasicFileAttributes.class);
            LocalDateTime date = LocalDateTime.ofInstant(a.lastModifiedTime().toInstant(), ZoneId.systemDefault());
            return new SauvegardeResponse(f.getFileName().toString(), a.size(), date);
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Impossible de lire la sauvegarde.");
        }
    }
}
