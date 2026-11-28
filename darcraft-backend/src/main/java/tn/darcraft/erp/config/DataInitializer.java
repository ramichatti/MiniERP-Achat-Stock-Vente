package tn.darcraft.erp.config;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.achat.AchatService;
import tn.darcraft.erp.achat.dto.CommandeAchatRequest;
import tn.darcraft.erp.achat.dto.LigneCommandeAchatRequest;
import tn.darcraft.erp.fournisseur.FournisseurService;
import tn.darcraft.erp.fournisseur.dto.FournisseurRequest;
import tn.darcraft.erp.produit.Categorie;
import tn.darcraft.erp.produit.CategorieRepository;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitService;
import tn.darcraft.erp.produit.dto.ProduitRequest;
import tn.darcraft.erp.stock.StockService;
import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;
import tn.darcraft.erp.vente.ModePaiement;
import tn.darcraft.erp.vente.VenteService;
import tn.darcraft.erp.vente.dto.LigneVenteRequest;
import tn.darcraft.erp.vente.dto.VenteRequest;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * Initialise la base au premier démarrage :
 * - toujours : un compte administrateur ;
 * - si darcraft.demo-data=true : employés, catégories, fournisseurs, produits artisanaux,
 *   achats (stock d'ouverture + réassorts) et ~45 jours d'historique de ventes.
 * Le stock ne vient que des achats (+) et ne sort que par les ventes (−).
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final BigDecimal TVA_19 = new BigDecimal("19.00");

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategorieRepository categorieRepository;
    private final FournisseurService fournisseurService;
    private final ProduitService produitService;
    private final AchatService achatService;
    private final VenteService venteService;
    private final StockService stockService;

    @Value("${darcraft.demo-data:true}")
    private boolean demoData;

    private final Map<String, Produit> produits = new HashMap<>();
    /** Stock d'ouverture par fournisseur : acheté avant la première vente. */
    private final Map<Long, List<LigneCommandeAchatRequest>> ouverture = new LinkedHashMap<>();

    @Override
    @Transactional
    public void run(String... args) {
        if (utilisateurRepository.count() > 0) {
            return;
        }
        Utilisateur admin = utilisateur("Trabelsi", "Mohamed", "admin", "admin@darcraft.tn", "98 100 200",
                Role.ADMIN, "admin123");
        log.info("Compte administrateur créé : admin / admin123 (à changer après la première connexion)");
        if (!demoData) {
            return;
        }

        Utilisateur employe = utilisateur("Ben Salah", "Amira", "employe", "amira.bensalah@darcraft.tn", "55 300 400",
                Role.EMPLOYE, "employe123");
        utilisateur("Gharbi", "Yassine", "yassine", "yassine.gharbi@darcraft.tn", "22 500 600",
                Role.EMPLOYE, "employe123");

        Map<String, Categorie> categories = creerCategories();
        Map<String, Long> fournisseurs = creerFournisseurs();

        LocalDateTime maintenant = LocalDateTime.now();
        creerProduits(categories, fournisseurs);
        creerAchatsOuverture(admin, maintenant.minusDays(50));
        // Les ventes ne consomment que le stock d'ouverture ; les réassorts récents arrivent ensuite.
        int nbVentes = creerHistoriqueVentes(List.of(admin, employe), maintenant);
        creerCommandesAchat(fournisseurs, admin, employe, LocalDate.now());
        stockService.recalculerTout();

        log.info("Données de démonstration DarCraft créées : {} produits, {} ventes.", produits.size(), nbVentes);
    }

    // ------------------------------------------------------------------ utilisateurs

    private Utilisateur utilisateur(String nom, String prenom, String username, String email, String tel,
                                    Role role, String motDePasse) {
        Utilisateur u = new Utilisateur();
        u.setNom(nom);
        u.setPrenom(prenom);
        u.setUsername(username);
        u.setEmail(email);
        u.setTelephone(tel);
        u.setRole(role);
        u.setActif(true);
        u.setPassword(passwordEncoder.encode(motDePasse));
        return utilisateurRepository.save(u);
    }

    // ------------------------------------------------------------------ référentiels

    private Map<String, Categorie> creerCategories() {
        Map<String, Categorie> m = new HashMap<>();
        String[][] data = {
                {"CER", "Poterie & Céramique", "Céramique de Nabeul, poterie berbère de Sejnane, faïence de Guellala"},
                {"TAP", "Tapis & Mergoum", "Tapis de Kairouan, mergoum et kilims tissés à la main"},
                {"CUI", "Cuivre & Dinanderie", "Plateaux ciselés, lanternes et ustensiles en cuivre de la Médina"},
                {"BIJ", "Bijoux traditionnels", "Bijoux berbères en argent : khomsa, khlel, bracelets"},
                {"VAN", "Vannerie & Alfa", "Paniers, couffins et chapeaux en alfa et palmier"},
                {"BOI", "Bois d'olivier", "Objets tournés en bois d'olivier de Sfax"},
                {"TEX", "Textile & Chéchia", "Chéchias, foutas et vêtements traditionnels brodés"},
                {"CUR", "Cuir & Maroquinerie", "Sacs, babouches (balgha) et articles en cuir artisanal"}
        };
        for (String[] d : data) {
            m.put(d[0], categorieRepository.save(new Categorie(d[1], d[2])));
        }
        return m;
    }

    private Map<String, Long> creerFournisseurs() {
        Map<String, Long> m = new HashMap<>();
        m.put("NABEUL", fournisseur("Atelier Céramique Nabeul", "1456789/B/A/M/000", "Hédi Ben Ammar", "72 285 120",
                "contact@ceramique-nabeul.tn", "Avenue Habib Thameur", "Nabeul", "Nabeul", "Céramique & Poterie"));
        m.put("SEJNANE", fournisseur("Coopérative des Potières de Sejnane", "1523641/C/N/000", "Fatma Jlassi",
                "72 466 210", "sejnane.poterie@gmail.com", "Route de Bizerte", "Sejnane", "Bizerte",
                "Poterie berbère modelée à la main"));
        m.put("KAIROUAN", fournisseur("Tapis El Kairouan", "1398562/A/M/000", "Mourad Saïdi", "77 230 455",
                "info@tapis-kairouan.tn", "Rue de la Grande Mosquée", "Kairouan", "Kairouan", "Tapis & Mergoum"));
        m.put("CUIVRE", fournisseur("Dinanderie Souk En-Nhas", "1287345/D/M/000", "Slim Chérif", "71 562 340",
                "dinanderie.nhas@gmail.com", "Souk En-Nhas, Médina", "Tunis", "Tunis", "Cuivre & Dinanderie"));
        m.put("DJERBA", fournisseur("Bijouterie Djerba Heritage", "1611234/E/M/000", "Rached Haddad", "75 650 870",
                "djerba.heritage@gmail.com", "Houmt Souk", "Djerba", "Médenine", "Bijoux en argent"));
        m.put("SFAX", fournisseur("Olivier d'Or Sfax", "1477820/B/M/000", "Nizar Kammoun", "74 410 990",
                "olivierdor.sfax@gmail.com", "Route de Gremda km 4", "Sfax", "Sfax", "Bois d'olivier"));
        m.put("VANNERIE", fournisseur("Vannerie Alfa Kasserine", "1534908/A/N/000", "Salha Amri", "77 470 315",
                null, "Cité Ennour", "Kasserine", "Kasserine", "Vannerie & Alfa"));
        m.put("TEXTILE", fournisseur("Chéchia & Textile El Bey", "1199874/C/M/000", "Ali Belhadj", "71 560 128",
                "chechia.elbey@gmail.com", "Souk Ech-Chaouachia, Médina", "Tunis", "Tunis", "Chéchia & textile"));
        m.put("CUIR", fournisseur("Maroquinerie Souk Ech-Chaouachine", "1402277/A/M/000", "Kais Mejri",
                "71 563 902", null, "Souk des Babouches, Médina", "Tunis", "Tunis", "Cuir & babouches"));
        return m;
    }

    private Long fournisseur(String rs, String mf, String contact, String tel, String email, String adresse,
                             String ville, String gouvernorat, String specialite) {
        return fournisseurService.creer(new FournisseurRequest(rs, mf, contact, tel, email, adresse, ville,
                gouvernorat, specialite, null, true)).id();
    }

    // ------------------------------------------------------------------ produits

    private void creerProduits(Map<String, Categorie> cat, Map<String, Long> frs) {
        produit("CER-001", "Plat décoratif Nabeul Ø40 cm", "Plat peint à la main, motifs floraux bleus et jaunes",
                cat.get("CER"), frs.get("NABEUL"), "Nabeul", "Céramique émaillée", "45.000", "85.000", 4, 18);
        produit("CER-002", "Service à thé céramique (6 tasses)", "Théière, plateau et 6 verres en céramique peinte",
                cat.get("CER"), frs.get("NABEUL"), "Nabeul", "Céramique", "60.000", "115.000", 3, 12);
        produit("CER-003", "Jarre berbère Sejnane", "Poterie modelée à la main par les femmes de Sejnane (UNESCO)",
                cat.get("CER"), frs.get("SEJNANE"), "Sejnane", "Argile", "70.000", "140.000", 2, 8);
        produit("CER-004", "Assiette murale motif poisson", "Assiette décorative, symbole porte-bonheur",
                cat.get("CER"), frs.get("NABEUL"), "Nabeul", "Céramique", "18.000", "38.000", 6, 35);
        produit("CER-005", "Poupée Sejnane en terre cuite", "Figurine traditionnelle peinte",
                cat.get("CER"), frs.get("SEJNANE"), "Sejnane", "Terre cuite", "22.000", "48.000", 4, 15);
        produit("TAP-001", "Mergoum Gafsa 150x200", "Tapis tissé main en laine naturelle",
                cat.get("TAP"), frs.get("KAIROUAN"), "Gafsa", "Laine", "380.000", "690.000", 1, 6);
        produit("TAP-002", "Tapis Kairouan Alloucha 120x180", "Tapis noué main, laine écrue Alloucha",
                cat.get("TAP"), frs.get("KAIROUAN"), "Kairouan", "Laine", "520.000", "950.000", 2, 1);
        produit("TAP-003", "Kilim berbère 80x150", "Kilim aux motifs géométriques berbères",
                cat.get("TAP"), frs.get("KAIROUAN"), "Kairouan", "Laine", "160.000", "310.000", 2, 9);
        produit("CUI-001", "Plateau en cuivre ciselé Ø50 cm", "Plateau gravé à la main, Souk En-Nhas",
                cat.get("CUI"), frs.get("CUIVRE"), "Tunis Médina", "Cuivre", "95.000", "180.000", 2, 7);
        produit("CUI-002", "Lanterne en cuivre ajourée", "Lanterne orientale à motifs ajourés",
                cat.get("CUI"), frs.get("CUIVRE"), "Tunis Médina", "Cuivre", "55.000", "110.000", 4, 3);
        produit("CUI-003", "Théière traditionnelle en cuivre", "Théière martelée et ciselée",
                cat.get("CUI"), frs.get("CUIVRE"), "Tunis Médina", "Cuivre", "40.000", "79.000", 3, 14);
        produit("BIJ-001", "Khomsa (main de Fatma) en argent", "Pendentif porte-bonheur en argent 925",
                cat.get("BIJ"), frs.get("DJERBA"), "Djerba", "Argent", "35.000", "75.000", 5, 25);
        produit("BIJ-002", "Bracelet berbère en argent ciselé", "Bracelet large gravé de motifs berbères",
                cat.get("BIJ"), frs.get("DJERBA"), "Djerba", "Argent", "85.000", "165.000", 3, 10);
        produit("BIJ-003", "Fibule (khlel) en argent", "Fibule traditionnelle de costume tunisien",
                cat.get("BIJ"), frs.get("DJERBA"), "Djerba", "Argent", "120.000", "240.000", 3, 2);
        produit("VAN-001", "Panier en alfa tressé", "Panier tressé à la main, anses en cuir",
                cat.get("VAN"), frs.get("VANNERIE"), "Kasserine", "Alfa", "12.000", "28.000", 8, 40);
        produit("VAN-002", "Couffin en palmier de Djerba", "Couffin de plage traditionnel",
                cat.get("VAN"), frs.get("VANNERIE"), "Djerba", "Palmier", "15.000", "35.000", 8, 30);
        produit("VAN-003", "Chapeau de paille Mdhalla", "Chapeau traditionnel à larges bords",
                cat.get("VAN"), frs.get("VANNERIE"), "Kasserine", "Alfa", "10.000", "25.000", 6, 28);
        produit("BOI-001", "Planche à découper en olivier", "Planche massive en bois d'olivier de Sfax",
                cat.get("BOI"), frs.get("SFAX"), "Sfax", "Bois d'olivier", "22.000", "48.000", 5, 24);
        produit("BOI-002", "Saladier en bois d'olivier Ø30", "Saladier tourné d'une seule pièce",
                cat.get("BOI"), frs.get("SFAX"), "Sfax", "Bois d'olivier", "38.000", "78.000", 4, 14);
        produit("BOI-003", "Set de 6 cuillères en olivier", "Cuillères sculptées à la main",
                cat.get("BOI"), frs.get("SFAX"), "Sfax", "Bois d'olivier", "14.000", "32.000", 6, 30);
        produit("TEX-001", "Chéchia rouge traditionnelle", "Chéchia en laine feutrée, Souk Ech-Chaouachia",
                cat.get("TEX"), frs.get("TEXTILE"), "Tunis Médina", "Laine feutrée", "25.000", "55.000", 5, 22);
        produit("TEX-002", "Fouta tissée main en coton", "Fouta traditionnelle à rayures",
                cat.get("TEX"), frs.get("TEXTILE"), "Mahdia", "Coton", "14.000", "32.000", 10, 45);
        produit("TEX-003", "Jebba homme en lin brodée", "Tenue traditionnelle brodée à la main",
                cat.get("TEX"), frs.get("TEXTILE"), "Tunis Médina", "Lin", "180.000", "350.000", 2, 0);
        produit("CUR-001", "Sac en cuir artisanal Médina", "Sac besace en cuir tanné végétal",
                cat.get("CUR"), frs.get("CUIR"), "Tunis Médina", "Cuir", "75.000", "150.000", 3, 11);
        produit("CUR-002", "Babouches en cuir (balgha)", "Balgha traditionnelle cousue main",
                cat.get("CUR"), frs.get("CUIR"), "Tunis Médina", "Cuir", "30.000", "65.000", 6, 26);
    }

    private void produit(String ref, String designation, String description, Categorie categorie, Long fournisseurId,
                         String origine, String matiere, String achat, String vente, int stockMin, int stockOuverture) {
        ProduitRequest req = new ProduitRequest(ref, designation, description, categorie.getId(), fournisseurId,
                origine, matiere, "Pièce", new BigDecimal(achat), new BigDecimal(vente), TVA_19, stockMin, true);
        Produit p = produitService.creerInterne(req);
        produits.put(ref, p);
        if (stockOuverture > 0) {
            ouverture.computeIfAbsent(fournisseurId, k -> new ArrayList<>())
                    .add(new LigneCommandeAchatRequest(p.getId(), stockOuverture, new BigDecimal(achat), null));
        }
    }

    /** Un achat d'ouverture par fournisseur : c'est lui qui constitue le stock de départ. */
    private void creerAchatsOuverture(Utilisateur admin, LocalDateTime date) {
        int i = 0;
        for (Map.Entry<Long, List<LigneCommandeAchatRequest>> e : ouverture.entrySet()) {
            achat(e.getKey(), date.withHour(9).withMinute(0).plusMinutes(10L * i++), "Stock d'ouverture de la boutique",
                    admin, e.getValue().toArray(LigneCommandeAchatRequest[]::new));
        }
    }

    // ------------------------------------------------------------------ achats

    private void creerCommandesAchat(Map<String, Long> frs, Utilisateur admin, Utilisateur employe, LocalDate auj) {
        // Tout achat saisi est réceptionné immédiatement (entrée en stock + CMUP)
        achat(frs.get("NABEUL"), auj.minusDays(20).atTime(10, 30), "Réassort saison touristique", employe,
                ligne("CER-001", 10, "44.000", null), ligne("CER-002", 6, "58.000", "18.000"),
                ligne("CER-004", 20, "17.500", null));
        achat(frs.get("DJERBA"), auj.minusDays(15).atTime(9, 45), null, admin,
                ligne("BIJ-003", 4, "130.000", "20.000"));
        achat(frs.get("SEJNANE"), auj.minusDays(8).atTime(11, 15), null, admin,
                ligne("CER-003", 5, "68.000", null), ligne("CER-005", 10, "21.000", "10.000"));
        achat(frs.get("KAIROUAN"), auj.minusDays(4).atTime(15, 0), "Livré par transporteur", admin,
                ligne("TAP-002", 3, "510.000", "30.000"), ligne("TAP-003", 5, "155.000", null));
        achat(frs.get("CUIVRE"), auj.minusDays(1).atTime(10, 0), null, employe,
                ligne("CUI-001", 4, "95.000", null), ligne("CUI-002", 6, "54.000", "12.000"));
    }

    private void achat(Long fournisseurId, LocalDateTime date, String notes, Utilisateur u,
                       LigneCommandeAchatRequest... lignes) {
        achatService.creerInterne(new CommandeAchatRequest(fournisseurId, date.toLocalDate(), notes, List.of(lignes)),
                u, date);
    }

    private LigneCommandeAchatRequest ligne(String ref, int qte, String prix, String reduction) {
        return new LigneCommandeAchatRequest(produits.get(ref).getId(), qte, new BigDecimal(prix),
                reduction == null ? null : new BigDecimal(reduction));
    }

    // ------------------------------------------------------------------ ventes

    private int creerHistoriqueVentes(List<Utilisateur> vendeurs, LocalDateTime maintenant) {
        Random rnd = new Random(2026);
        List<Produit> catalogue = new ArrayList<>(produits.values());
        catalogue.sort((a, b) -> a.getReference().compareTo(b.getReference()));
        int total = 0;

        for (int d = 44; d >= 0; d--) {
            LocalDate jour = maintenant.toLocalDate().minusDays(d);
            boolean weekEnd = jour.getDayOfWeek() == DayOfWeek.SATURDAY || jour.getDayOfWeek() == DayOfWeek.SUNDAY;
            int nb = weekEnd ? 2 + rnd.nextInt(3) : rnd.nextInt(3);
            List<LocalDateTime> heures = new ArrayList<>();
            for (int i = 0; i < nb; i++) {
                LocalDateTime h = jour.atTime(LocalTime.of(9 + rnd.nextInt(10), rnd.nextInt(60)));
                if (h.isAfter(maintenant)) {
                    h = maintenant.minusMinutes(5L + rnd.nextInt(120));
                }
                heures.add(h);
            }
            Collections.sort(heures);
            for (LocalDateTime heure : heures) {
                if (venteAleatoire(rnd, catalogue, vendeurs, heure)) {
                    total++;
                }
            }
        }
        return total;
    }

    private boolean venteAleatoire(Random rnd, List<Produit> catalogue, List<Utilisateur> vendeurs,
                                   LocalDateTime date) {
        int nbLignes = 1 + rnd.nextInt(3);
        List<LigneVenteRequest> lignes = new ArrayList<>();
        Set<Long> dejaPris = new HashSet<>();
        for (int i = 0; i < nbLignes * 3 && lignes.size() < nbLignes; i++) {
            Produit p = catalogue.get(rnd.nextInt(catalogue.size()));
            int qte = p.getPrixVenteHT().compareTo(new BigDecimal("300")) > 0 ? 1 : 1 + rnd.nextInt(3);
            if (dejaPris.contains(p.getId()) || p.getQuantiteStock() - qte <= p.getStockMinimum()) {
                continue;
            }
            // De temps en temps, une réduction de 2 ou 5 DT par article (sur les articles assez chers).
            BigDecimal reduction = rnd.nextInt(10) == 0 && p.getPrixVenteHT().compareTo(new BigDecimal("20")) > 0
                    ? new BigDecimal(rnd.nextBoolean() ? "2" : "5") : null;
            lignes.add(new LigneVenteRequest(p.getId(), qte, null, reduction));
            dejaPris.add(p.getId());
        }
        if (lignes.isEmpty()) {
            return false;
        }
        int r = rnd.nextInt(100);
        ModePaiement mode = r < 50 ? ModePaiement.ESPECES
                : r < 85 ? ModePaiement.CARTE_BANCAIRE
                : r < 95 ? ModePaiement.CHEQUE : ModePaiement.VIREMENT;
        Utilisateur vendeur = vendeurs.get(rnd.nextInt(vendeurs.size()));
        venteService.creerInterne(new VenteRequest(mode, null, lignes), vendeur, date);
        return true;
    }
}
