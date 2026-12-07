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
import tn.darcraft.erp.charge.Charge;
import tn.darcraft.erp.charge.ChargeRepository;
import tn.darcraft.erp.charge.TypeCharge;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.fournisseur.FournisseurService;
import tn.darcraft.erp.fournisseur.dto.FournisseurRequest;
import tn.darcraft.erp.produit.Categorie;
import tn.darcraft.erp.produit.CategorieRepository;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitService;
import tn.darcraft.erp.produit.SousCategorie;
import tn.darcraft.erp.produit.SousCategorieRepository;
import tn.darcraft.erp.produit.dto.ProduitRequest;
import tn.darcraft.erp.stock.StockService;
import tn.darcraft.erp.stock.TypeMouvement;
import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;
import tn.darcraft.erp.vente.ModePaiement;
import tn.darcraft.erp.vente.VenteService;
import tn.darcraft.erp.vente.dto.LigneVenteRequest;
import tn.darcraft.erp.vente.dto.VenteRequest;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * Initialise une base vide au premier démarrage :
 * - toujours : un compte administrateur ;
 * - si darcraft.demo-data=true : données fictives couvrant toutes les fonctions de l'application :
 *   employés, catégories et sous-catégories, fournisseurs, 25 articles (couleur, design, seuil de quantité),
 *   achats (stock d'ouverture + réassorts avec prix vendeur), ~45 jours de ventes (au-dessus du prix vendeur),
 *   quelques casses et les charges (électricité, internet, eau) des 3 derniers mois ; taux de commission des employés.
 * Le stock ne vient que des achats (+) et ne sort que par les ventes et les casses (−).
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final BigDecimal TVA_19 = new BigDecimal("19.00");

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategorieRepository categorieRepository;
    private final SousCategorieRepository sousCategorieRepository;
    private final FournisseurService fournisseurService;
    private final ProduitService produitService;
    private final AchatService achatService;
    private final VenteService venteService;
    private final StockService stockService;
    private final SequenceService sequenceService;
    private final ChargeRepository chargeRepository;
    private final tn.darcraft.erp.reclamation.ReclamationRepository reclamationRepository;
    private final tn.darcraft.erp.powerbi.RapportPowerBiRepository rapportPowerBiRepository;

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;

    @Value("${darcraft.demo-data:true}")
    private boolean demoData;

    /** Articles créés, par code interne (CER-001…) : leur n° réel est attribué automatiquement (PRD-00001…). */
    private final Map<String, Produit> produits = new LinkedHashMap<>();
    private final Map<String, SousCategorie> sousCategories = new HashMap<>();
    private final Map<String, Long> fournisseurs = new HashMap<>();
    /** Stock d'ouverture par fournisseur : acheté avant la première vente. */
    private final Map<Long, List<LigneCommandeAchatRequest>> ouverture = new LinkedHashMap<>();

    @Override
    @Transactional
    public void run(String... args) {
        if (utilisateurRepository.count() > 0) {
            return;
        }
        Utilisateur admin = utilisateur("Chatti", "Rami", "admin", "rami.chatti@darcraft.tn", "98 100 200",
                Role.ADMIN, "admin123");
        log.info("Compte administrateur créé : admin / admin123 (à changer après la première connexion)");
        if (!demoData) {
            return;
        }

        // Taux de commission : salaire = (prix de vente − prix vendeur) × taux
        Utilisateur employe = utilisateur("Ben Salah", "Amira", "employe", "a.bensalah@darcraft.tn", "55 300 400",
                Role.EMPLOYE, "employe123");
        employe.setTauxCommission(new BigDecimal("10.00"));
        Utilisateur yassine = utilisateur("Gharbi", "Yassine", "yassine", "yassine.gharbi@darcraft.tn", "22 500 600",
                Role.EMPLOYE, "employe123");
        yassine.setTauxCommission(new BigDecimal("8.00"));

        creerCategories();
        creerFournisseurs();

        LocalDateTime maintenant = LocalDateTime.now();
        creerProduits();
        creerAchatsOuverture(admin, maintenant.minusDays(50));
        // Les ventes ne consomment que le stock d'ouverture ; les réassorts récents arrivent ensuite.
        int nbVentes = creerHistoriqueVentes(List.of(admin, employe, employe, yassine), maintenant);
        creerReassorts(admin, employe, LocalDate.now());
        int nbCasses = creerCasses(admin, employe, maintenant);
        int nbCharges = creerCharges(admin, LocalDate.now());
        stockService.recalculerTout();
        int nbReclamations = creerReclamations(admin, employe, yassine, maintenant);
        creerExemplePowerBi();

        log.info("Données de démonstration créées : {} articles, {} ventes, {} casses, {} charges, {} réclamations.",
                produits.size(), nbVentes, nbCasses, nbCharges, nbReclamations);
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

    // ------------------------------------------------------------------ catégories et sous-catégories

    private void creerCategories() {
        Categorie cer = categorie("Poterie & Céramique", "Céramique de Nabeul, poterie berbère de Sejnane, faïence de Guellala");
        sous("CER-PLATS", cer, "Plats & assiettes", "Plats décoratifs et assiettes murales peints à la main");
        sous("CER-THE", cer, "Services à thé", "Théières, plateaux et verres en céramique");
        sous("CER-JARRES", cer, "Jarres & figurines", "Poterie modelée de Sejnane");

        Categorie tap = categorie("Tapis & Mergoum", "Tapis de Kairouan, mergoum et kilims tissés à la main");
        sous("TAP-TISSES", tap, "Mergoum & kilims", "Tapis tissés à motifs géométriques");
        sous("TAP-NOUES", tap, "Tapis noués", "Tapis noués main de Kairouan");

        Categorie cui = categorie("Cuivre & Dinanderie", "Plateaux ciselés, lanternes et ustensiles en cuivre de la Médina");
        sous("CUI-PLATEAUX", cui, "Plateaux", "Plateaux gravés et ciselés");
        sous("CUI-LUMINAIRES", cui, "Luminaires", "Lanternes et suspensions ajourées");
        sous("CUI-TABLE", cui, "Arts de la table", "Théières et ustensiles martelés");

        Categorie bij = categorie("Bijoux traditionnels", "Bijoux berbères en argent : khomsa, khlel, bracelets");
        sous("BIJ-PENDENTIFS", bij, "Pendentifs", "Khomsa et pendentifs porte-bonheur");
        sous("BIJ-BRACELETS", bij, "Bracelets", "Bracelets berbères ciselés");
        sous("BIJ-FIBULES", bij, "Fibules", "Khlel du costume traditionnel");

        Categorie van = categorie("Vannerie & Alfa", "Paniers, couffins et chapeaux en alfa et palmier");
        sous("VAN-PANIERS", van, "Paniers & couffins", "Paniers et couffins tressés");
        sous("VAN-CHAPEAUX", van, "Chapeaux", "Chapeaux de paille traditionnels");

        Categorie boi = categorie("Bois d'olivier", "Objets tournés en bois d'olivier de Sfax");
        sous("BOI-CUISINE", boi, "Ustensiles de cuisine", "Planches, cuillères et spatules");
        sous("BOI-SALADIERS", boi, "Saladiers & bols", "Pièces tournées d'un seul bloc");

        Categorie tex = categorie("Textile & Chéchia", "Chéchias, foutas et vêtements traditionnels brodés");
        sous("TEX-CHECHIAS", tex, "Chéchias", "Chéchias en laine feutrée");
        sous("TEX-FOUTAS", tex, "Foutas", "Foutas tissées main");
        sous("TEX-TENUES", tex, "Tenues traditionnelles", "Jebbas et tenues brodées");

        Categorie cur = categorie("Cuir & Maroquinerie", "Sacs, babouches (balgha) et articles en cuir artisanal");
        sous("CUR-SACS", cur, "Sacs", "Sacs et besaces en cuir tanné");
        sous("CUR-BABOUCHES", cur, "Babouches", "Balgha cousues main");
    }

    private Categorie categorie(String nom, String description) {
        return categorieRepository.save(new Categorie(nom, description));
    }

    private void sous(String cle, Categorie categorie, String nom, String description) {
        sousCategories.put(cle, sousCategorieRepository.save(new SousCategorie(categorie, nom, description)));
    }

    // ------------------------------------------------------------------ fournisseurs

    private void creerFournisseurs() {
        fournisseurs.put("NABEUL", fournisseur("Atelier Céramique Nabeul", "1456789/B/A/M/000", "Hédi Ben Ammar", "72 285 120",
                "contact@ceramique-nabeul.tn", "Avenue Habib Thameur", "Nabeul", "Nabeul", "Céramique & Poterie"));
        fournisseurs.put("SEJNANE", fournisseur("Coopérative des Potières de Sejnane", "1523641/C/N/000", "Fatma Jlassi",
                "72 466 210", "sejnane.poterie@gmail.com", "Route de Bizerte", "Sejnane", "Bizerte",
                "Poterie berbère modelée à la main"));
        fournisseurs.put("KAIROUAN", fournisseur("Tapis El Kairouan", "1398562/A/M/000", "Mourad Saïdi", "77 230 455",
                "info@tapis-kairouan.tn", "Rue de la Grande Mosquée", "Kairouan", "Kairouan", "Tapis & Mergoum"));
        fournisseurs.put("CUIVRE", fournisseur("Dinanderie Souk En-Nhas", "1287345/D/M/000", "Slim Chérif", "71 562 340",
                "dinanderie.nhas@gmail.com", "Souk En-Nhas, Médina", "Tunis", "Tunis", "Cuivre & Dinanderie"));
        fournisseurs.put("DJERBA", fournisseur("Bijouterie Djerba Heritage", "1611234/E/M/000", "Rached Haddad", "75 650 870",
                "djerba.heritage@gmail.com", "Houmt Souk", "Djerba", "Médenine", "Bijoux en argent"));
        fournisseurs.put("SFAX", fournisseur("Olivier d'Or Sfax", "1477820/B/M/000", "Nizar Kammoun", "74 410 990",
                "olivierdor.sfax@gmail.com", "Route de Gremda km 4", "Sfax", "Sfax", "Bois d'olivier"));
        fournisseurs.put("VANNERIE", fournisseur("Vannerie Alfa Kasserine", "1534908/A/N/000", "Salha Amri", "77 470 315",
                null, "Cité Ennour", "Kasserine", "Kasserine", "Vannerie & Alfa"));
        fournisseurs.put("TEXTILE", fournisseur("Chéchia & Textile El Bey", "1199874/C/M/000", "Ali Belhadj", "71 560 128",
                "chechia.elbey@gmail.com", "Souk Ech-Chaouachia, Médina", "Tunis", "Tunis", "Chéchia & textile"));
        fournisseurs.put("CUIR", fournisseur("Maroquinerie Souk Ech-Chaouachine", "1402277/A/M/000", "Kais Mejri",
                "71 563 902", null, "Souk des Babouches, Médina", "Tunis", "Tunis", "Cuir & babouches"));
    }

    private Long fournisseur(String rs, String mf, String contact, String tel, String email, String adresse,
                             String ville, String gouvernorat, String specialite) {
        return fournisseurService.creer(new FournisseurRequest(rs, mf, contact, tel, email, adresse, ville,
                gouvernorat, specialite, null, true)).id();
    }

    // ------------------------------------------------------------------ articles

    private void creerProduits() {
        // code, sous-catégorie, nom, description, couleur, design, fournisseur, coût HT, prix de vente HT, stock d'ouverture, seuil
        produit("CER-001", "CER-PLATS", "Plat décoratif Nabeul Ø40 cm", "Plat peint à la main, motifs floraux bleus et jaunes",
                "Bleu et jaune", "Floral", "NABEUL", "45.000", "85.000", 18, 6);
        produit("CER-002", "CER-THE", "Service à thé céramique (6 tasses)", "Théière, plateau et 6 verres en céramique peinte",
                "Blanc et bleu", "Arabesque", "NABEUL", "60.000", "115.000", 12, 4);
        produit("CER-003", "CER-JARRES", "Jarre berbère Sejnane", "Poterie modelée à la main par les femmes de Sejnane (UNESCO)",
                "Ocre et noir", "Berbère", "SEJNANE", "70.000", "140.000", 8, 3);
        produit("CER-004", "CER-PLATS", "Assiette murale motif poisson", "Assiette décorative, symbole porte-bonheur",
                "Bleu turquoise", "Poisson", "NABEUL", "18.000", "38.000", 35, 10);
        produit("CER-005", "CER-JARRES", "Poupée Sejnane en terre cuite", "Figurine traditionnelle peinte",
                "Terre et noir", "Berbère", "SEJNANE", "22.000", "48.000", 15, 5);
        produit("TAP-001", "TAP-TISSES", "Mergoum Gafsa 150x200", "Tapis tissé main en laine naturelle",
                "Rouge et noir", "Géométrique", "KAIROUAN", "380.000", "690.000", 6, 2);
        produit("TAP-002", "TAP-NOUES", "Tapis Kairouan Alloucha 120x180", "Tapis noué main, laine écrue Alloucha",
                "Écru", "Alloucha", "KAIROUAN", "520.000", "950.000", 1, 2);
        produit("TAP-003", "TAP-TISSES", "Kilim berbère 80x150", "Kilim aux motifs géométriques berbères",
                "Multicolore", "Berbère", "KAIROUAN", "160.000", "310.000", 9, 3);
        produit("CUI-001", "CUI-PLATEAUX", "Plateau en cuivre ciselé Ø50 cm", "Plateau gravé à la main, Souk En-Nhas",
                "Cuivre", "Ciselé", "CUIVRE", "95.000", "180.000", 7, 3);
        produit("CUI-002", "CUI-LUMINAIRES", "Lanterne en cuivre ajourée", "Lanterne orientale à motifs ajourés",
                "Cuivre", "Ajouré", "CUIVRE", "55.000", "110.000", 3, 4);
        produit("CUI-003", "CUI-TABLE", "Théière traditionnelle en cuivre", "Théière martelée et ciselée",
                "Cuivre", "Martelé", "CUIVRE", "40.000", "79.000", 14, 5);
        produit("BIJ-001", "BIJ-PENDENTIFS", "Khomsa (main de Fatma) en argent", "Pendentif porte-bonheur en argent 925",
                "Argent", "Khomsa", "DJERBA", "35.000", "75.000", 25, 8);
        produit("BIJ-002", "BIJ-BRACELETS", "Bracelet berbère en argent ciselé", "Bracelet large gravé de motifs berbères",
                "Argent", "Berbère", "DJERBA", "85.000", "165.000", 10, 4);
        produit("BIJ-003", "BIJ-FIBULES", "Fibule (khlel) en argent", "Fibule traditionnelle de costume tunisien",
                "Argent", "Traditionnel", "DJERBA", "120.000", "240.000", 2, 3);
        produit("VAN-001", "VAN-PANIERS", "Panier en alfa tressé", "Panier tressé à la main, anses en cuir",
                "Naturel et marron", "Tressé", "VANNERIE", "12.000", "28.000", 40, 12);
        produit("VAN-002", "VAN-PANIERS", "Couffin en palmier de Djerba", "Couffin de plage traditionnel",
                "Naturel", "Rayé", "VANNERIE", "15.000", "35.000", 30, 10);
        produit("VAN-003", "VAN-CHAPEAUX", "Chapeau de paille Mdhalla", "Chapeau traditionnel à larges bords",
                "Naturel", "Mdhalla", "VANNERIE", "10.000", "25.000", 28, 8);
        produit("BOI-001", "BOI-CUISINE", "Planche à découper en olivier", "Planche massive en bois d'olivier de Sfax",
                "Bois naturel", "Massif", "SFAX", "22.000", "48.000", 24, 6);
        produit("BOI-002", "BOI-SALADIERS", "Saladier en bois d'olivier Ø30", "Saladier tourné d'une seule pièce",
                "Bois naturel", "Tourné", "SFAX", "38.000", "78.000", 14, 5);
        produit("BOI-003", "BOI-CUISINE", "Set de 6 cuillères en olivier", "Cuillères sculptées à la main",
                "Bois naturel", "Sculpté", "SFAX", "14.000", "32.000", 30, 8);
        produit("TEX-001", "TEX-CHECHIAS", "Chéchia rouge traditionnelle", "Chéchia en laine feutrée, Souk Ech-Chaouachia",
                "Rouge", "Classique", "TEXTILE", "25.000", "55.000", 22, 6);
        produit("TEX-002", "TEX-FOUTAS", "Fouta tissée main en coton", "Fouta traditionnelle à rayures",
                "Bleu et blanc", "Rayé", "TEXTILE", "14.000", "32.000", 45, 12);
        produit("TEX-003", "TEX-TENUES", "Jebba homme en lin brodée", "Tenue traditionnelle brodée à la main",
                "Blanc cassé", "Brodé", "TEXTILE", "180.000", "350.000", 0, 2);
        produit("CUR-001", "CUR-SACS", "Sac en cuir artisanal Médina", "Sac besace en cuir tanné végétal",
                "Marron", "Besace", "CUIR", "75.000", "150.000", 11, 4);
        produit("CUR-002", "CUR-BABOUCHES", "Babouches en cuir (balgha)", "Balgha traditionnelle cousue main",
                "Jaune", "Balgha", "CUIR", "30.000", "65.000", 26, 8);
    }

    private void produit(String cle, String sousCategorie, String designation, String description, String couleur,
                         String design, String fournisseur, String achat, String vente, int stockOuverture, int seuil) {
        SousCategorie sc = sousCategories.get(sousCategorie);
        Long fournisseurId = fournisseurs.get(fournisseur);
        // N° (PRD-00001…) et code-barres EAN-13 attribués automatiquement
        ProduitRequest req = new ProduitRequest(null, designation, description, sc.getCategorie().getId(), fournisseurId,
                couleur, design, new BigDecimal(achat), new BigDecimal(vente), TVA_19, true, seuil, null, sc.getId());
        Produit p = produitService.creerInterne(req);
        produits.put(cle, p);
        if (stockOuverture > 0) {
            ouverture.computeIfAbsent(fournisseurId, k -> new ArrayList<>())
                    .add(new LigneCommandeAchatRequest(p.getId(), stockOuverture, new BigDecimal(achat), null));
        }
    }

    // ------------------------------------------------------------------ achats

    /** Un achat d'ouverture par fournisseur : c'est lui qui constitue le stock de départ. */
    private void creerAchatsOuverture(Utilisateur admin, LocalDateTime date) {
        int i = 0;
        for (Map.Entry<Long, List<LigneCommandeAchatRequest>> e : ouverture.entrySet()) {
            achat(e.getKey(), date.withHour(9).withMinute(0).plusMinutes(10L * i++), "Stock d'ouverture de la boutique",
                    admin, e.getValue().toArray(LigneCommandeAchatRequest[]::new));
        }
    }

    /** Réassorts récents ; certains fixent un nouveau prix vendeur (TTC) pour l'article. */
    private void creerReassorts(Utilisateur admin, Utilisateur employe, LocalDate auj) {
        achat("NABEUL", auj.minusDays(20).atTime(10, 30), "Réassort saison touristique", employe,
                ligne("CER-001", 10, "44.000", "99.000"), ligne("CER-002", 6, "58.000", "135.000"),
                ligne("CER-004", 20, "17.500", null));
        achat("DJERBA", auj.minusDays(15).atTime(9, 45), null, admin,
                ligne("BIJ-003", 4, "130.000", "295.000"));
        achat("SEJNANE", auj.minusDays(8).atTime(11, 15), null, admin,
                ligne("CER-003", 5, "68.000", null), ligne("CER-005", 10, "21.000", "55.000"));
        achat("KAIROUAN", auj.minusDays(4).atTime(15, 0), "Livré par transporteur", admin,
                ligne("TAP-002", 3, "510.000", "1150.000"), ligne("TAP-003", 5, "155.000", null));
        achat("CUIVRE", auj.minusDays(1).atTime(10, 0), null, employe,
                ligne("CUI-001", 4, "95.000", "215.000"), ligne("CUI-002", 6, "54.000", null));
    }

    private void achat(String fournisseur, LocalDateTime date, String notes, Utilisateur u,
                       LigneCommandeAchatRequest... lignes) {
        achat(fournisseurs.get(fournisseur), date, notes, u, lignes);
    }

    private void achat(Long fournisseurId, LocalDateTime date, String notes, Utilisateur u,
                       LigneCommandeAchatRequest... lignes) {
        achatService.creerInterne(new CommandeAchatRequest(fournisseurId, date.toLocalDate(), notes, List.of(lignes)),
                u, date);
    }

    private LigneCommandeAchatRequest ligne(String cle, int qte, String prix, String prixVendeur) {
        return new LigneCommandeAchatRequest(produits.get(cle).getId(), qte, new BigDecimal(prix),
                prixVendeur == null ? null : new BigDecimal(prixVendeur));
    }

    // ------------------------------------------------------------------ ventes

    private int creerHistoriqueVentes(List<Utilisateur> vendeurs, LocalDateTime maintenant) {
        Random rnd = new Random(2026);
        List<Produit> catalogue = new ArrayList<>(produits.values());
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
            // Les ventes de démonstration gardent au moins une pièce en stock.
            if (dejaPris.contains(p.getId()) || p.getQuantiteStock() - qte <= 0) {
                continue;
            }
            // Prix saisi par le vendeur : au-dessus du prix vendeur (+0 à +20 %), arrondi au dinar supérieur.
            // L'écart avec le prix vendeur fait le salaire du vendeur.
            int marge = rnd.nextInt(5) == 0 ? 0 : 3 + rnd.nextInt(18);
            BigDecimal prix = p.getPrixVenteTTC().multiply(BigDecimal.valueOf(100 + marge))
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.CEILING);
            lignes.add(new LigneVenteRequest(p.getId(), qte, prix));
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

    // ------------------------------------------------------------------ casses

    /** Quelques articles cassés en magasin (une pièce chacun : le journal ne passe jamais sous zéro). */
    private int creerCasses(Utilisateur admin, Utilisateur employe, LocalDateTime maintenant) {
        casse("CER-004", maintenant.minusDays(27).withHour(18).withMinute(40), "Tombée de l'étagère pendant le rangement", admin);
        casse("CER-002", maintenant.minusDays(18).withHour(9).withMinute(5), "Théière fissurée à la livraison", employe);
        casse("CER-001", maintenant.minusDays(9).withHour(12).withMinute(20), "Plat ébréché par un client", employe);
        casse("CUI-002", maintenant.minusDays(1).withHour(16).withMinute(10), "Verre de la lanterne brisé au déballage", admin);
        return 4;
    }

    private void casse(String cle, LocalDateTime date, String motif, Utilisateur u) {
        String numero = sequenceService.prochainNumeroAnnuel("CAS", date.getYear());
        stockService.enregistrer(produits.get(cle), TypeMouvement.SORTIE_CASSE, 1, numero, motif, u, date);
    }

    // ------------------------------------------------------------------ charges

    /** Électricité, internet et eau des 3 derniers mois (jusqu'à aujourd'hui), plus une charge « Autre ». */
    private int creerCharges(Utilisateur admin, LocalDate auj) {
        String[] electricite = {"118.400", "132.700", "126.300"};
        String[] eau = {"31.250", "28.900", "30.600"};
        int n = 0;
        for (int k = 2; k >= 0; k--) {
            YearMonth mois = YearMonth.from(auj).minusMonths(k);
            String nomMois = mois.getMonth().getDisplayName(TextStyle.FULL, Locale.FRENCH);
            n += charge(TypeCharge.INTERNET, "Abonnement fibre " + nomMois, "59.000", mois.atDay(2), auj, admin);
            n += charge(TypeCharge.ELECTRICITE, "Facture électricité " + nomMois, electricite[2 - k], mois.atDay(25), auj, admin);
            n += charge(TypeCharge.EAU, "Facture eau " + nomMois, eau[2 - k], mois.atDay(28), auj, admin);
        }
        n += charge(TypeCharge.AUTRE, "Papier cadeau et sacs d'emballage", "45.000",
                YearMonth.from(auj).minusMonths(1).atDay(14), auj, admin);
        return n;
    }

    /** Ajoute la charge si sa date est passée ; renvoie 1 si elle a été créée. */
    private int charge(TypeCharge type, String libelle, String montant, LocalDate date, LocalDate auj, Utilisateur admin) {
        if (date.isAfter(auj)) {
            return 0;
        }
        Charge c = new Charge();
        c.setType(type);
        c.setLibelle(libelle);
        c.setMontant(new BigDecimal(montant));
        c.setDateCharge(date);
        c.setCreePar(admin);
        chargeRepository.save(c);
        return 1;
    }

    // ------------------------------------------------------------------ réclamations et Power BI

    /** Réclamations d'exemple : une ouverte, une en cours, une résolue et une rejetée. */
    private int creerReclamations(Utilisateur admin, Utilisateur employe, Utilisateur yassine, LocalDateTime maintenant) {
        reclamation(employe, "Imprimante de tickets bloquée", "L'imprimante de la caisse 2 ne sort plus de tickets depuis ce matin.",
                tn.darcraft.erp.reclamation.CategorieReclamation.MATERIEL, tn.darcraft.erp.reclamation.PrioriteReclamation.HAUTE,
                tn.darcraft.erp.reclamation.StatutReclamation.OUVERTE, null, null, maintenant.minusHours(3));
        reclamation(yassine, "Article introuvable en réserve", "Le plateau en cuivre ciselé affiche 4 en stock mais la réserve est vide.",
                tn.darcraft.erp.reclamation.CategorieReclamation.STOCK, tn.darcraft.erp.reclamation.PrioriteReclamation.NORMALE,
                tn.darcraft.erp.reclamation.StatutReclamation.EN_COURS, admin, null, maintenant.minusDays(1));
        reclamation(employe, "Commission du mois incomplète", "Deux ventes du 12 n'apparaissent pas dans mon montant du mois.",
                tn.darcraft.erp.reclamation.CategorieReclamation.PAIE, tn.darcraft.erp.reclamation.PrioriteReclamation.HAUTE,
                tn.darcraft.erp.reclamation.StatutReclamation.RESOLUE, admin,
                "Les deux ventes étaient au prix vendeur : elles ne donnent pas de commission. Montant vérifié.", maintenant.minusDays(4));
        reclamation(yassine, "Changer mes horaires du samedi", "Je souhaite commencer à 10 h le samedi.",
                tn.darcraft.erp.reclamation.CategorieReclamation.HORAIRES, tn.darcraft.erp.reclamation.PrioriteReclamation.BASSE,
                tn.darcraft.erp.reclamation.StatutReclamation.REJETEE, admin,
                "Le samedi est le jour le plus chargé : ouverture à 9 h maintenue.", maintenant.minusDays(6));
        return 4;
    }

    private void reclamation(Utilisateur auteur, String objet, String description,
                             tn.darcraft.erp.reclamation.CategorieReclamation categorie,
                             tn.darcraft.erp.reclamation.PrioriteReclamation priorite,
                             tn.darcraft.erp.reclamation.StatutReclamation statut, Utilisateur traitePar, String reponse,
                             LocalDateTime date) {
        tn.darcraft.erp.reclamation.Reclamation r = new tn.darcraft.erp.reclamation.Reclamation();
        r.setNumero(sequenceService.prochainNumeroAnnuel("REC", date.getYear()));
        r.setObjet(objet);
        r.setDescription(description);
        r.setCategorie(categorie);
        r.setPriorite(priorite);
        r.setStatut(statut);
        r.setAuteur(auteur);
        r.setTraitePar(traitePar);
        r.setReponse(reponse);
        if (statut != tn.darcraft.erp.reclamation.StatutReclamation.OUVERTE) {
            r.setDatePriseEnCharge(date.plusHours(2));
        }
        if (statut.estCloturee()) {
            r.setDateCloture(date.plusDays(1));
        }
        reclamationRepository.saveAndFlush(r);
        // Date de création dans le passé (la base la fixe à l'insertion) : suivi cohérent
        entityManager.createNativeQuery("update reclamations set created_at = ?1 where id = ?2")
                .setParameter(1, date).setParameter(2, r.getId()).executeUpdate();
    }

    /** Tableau Power BI d'exemple (rapport intégré avec les données de l'application). */
    private void creerExemplePowerBi() {
        tn.darcraft.erp.powerbi.RapportPowerBi r = new tn.darcraft.erp.powerbi.RapportPowerBi();
        r.setNom("Exemple – Analyse des ventes");
        r.setDescription("Rapport de démonstration avec les données de l'application");
        r.setLien("exemple:ventes");
        r.setActif(true);
        rapportPowerBiRepository.save(r);
    }
}
