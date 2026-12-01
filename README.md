<div align="center">

# 🏺 DarCraft — Mini-ERP pour boutique d'artisanat tunisien

**Achats · Stock · Ventes (boutique) · Utilisateurs · Fournisseurs · Produits**

Spring Boot 4 · Angular 21 · MySQL · JWT

</div>

---

## 📌 Présentation

**DarCraft** est un mini-ERP web destiné à une boutique d'artisanat tunisien (poterie de Nabeul et de Sejnane, tapis de Kairouan, cuivre de la Médina, bijoux en argent de Djerba, bois d'olivier de Sfax…).

L'application couvre le cycle complet **fournisseur → stock → vente au comptoir** :

1. **Achats** : l'utilisateur saisit la facture du fournisseur ; à la validation, les articles entrent **immédiatement** en stock (avec recalcul du coût moyen pondéré). Pas de statut, comme pour les ventes.
2. **Stock** : il ne bouge que de deux façons, **+ à chaque achat** (« Entrée achat ») et **− à chaque vente** (« Sortie vente ») ; chaque écriture est tracée dans le journal ; deux états seulement : **Disponible** ou **Rupture** (stock à 0) ; valorisation.
3. **Ventes (local)** : vente au comptoir validée immédiatement, prix unitaire TTC saisi sur chaque ligne (sans réduction), **montant total = somme des lignes**, **montant en toutes lettres**, impression A4.

L'interface reprend les codes de **Microsoft Dynamics 365 Business Central** (voir la section Interface ci-dessous).

Le projet est réalisé dans le cadre d'un **Projet de Fin d'Études (PFE)**.

---

## 🖥️ Interface (style Business Central)

| Élément Business Central | Dans DarCraft |
|---|---|
| **Barre d'application** noire | Logo, recherche « Que voulez-vous faire ? » (**Alt+Q** / Ctrl+K), notifications de stock, paramètres (langue FR / EN), profil |
| **Barre de navigation** | « Boutique » + nom de l'application + menus Tableau de bord · Ventes · Achats · Stock · Reporting · Administration |
| **Tableau de bord** | Bandeau d'accueil (date, actualités du jour, actions rapides), 5 cartes d'indicateurs dont le **gain net**, graphique ventes / achats / gain net, bilan par période, activité du stock et listes |
| **Connexion** | Page en deux panneaux : identité de la boutique (logo, description, atouts) et formulaire (icônes, afficher le mot de passe, alerte majuscules) |
| **Pages de liste** | Barre de commandes (Nouveau, Modifier, Supprimer…), recherche, **vues** (Aujourd'hui, 7 jours, En rupture…), filtres, grille avec ligne sélectionnée |
| **FactBox** | Volet de droite contextuel : détails de l'article, du fournisseur, lignes et totaux du document sélectionné |
| **Fiches / documents** | **FastTabs** repliables (Général, Lignes, Paiement…), champs à **pointillés**, totaux en bas des lignes |
| **Lignes de document** | Saisie du n° d'article avec **liste de recherche** (lookup), action **« Sélectionner des articles »** (choix multiple avec quantités) |
| **Boîtes de dialogue** | Boutons **OK / Annuler**, confirmations **Oui / Non** |

Police Segoe UI, couleur d'accent sarcelle, interface responsive (tablette et téléphone).

**Logo** : `LogoDarCraft.png` (racine du projet) est décliné dans `darcraft-frontend/public/` en `logo.png` (256 px), `logo-128.png`, `favicon.png` et `apple-touch-icon.png`. Il apparaît dans la barre d'application, sur la page de connexion, en favicon et en en-tête des factures de vente et d'achat imprimées.

---

## ✨ Fonctionnalités

### 🔐 Authentification & utilisateurs
- Connexion sécurisée par **jeton JWT** (HMAC-SHA256, expiration 8 h), mots de passe chiffrés **BCrypt**.
- Rôles : **`ADMIN`** et **`EMPLOYE`** (enum `Role`).
- Gestion des comptes (admin) : création, modification, activation/désactivation, réinitialisation du mot de passe, suppression.
- Garde-fous : impossible de se désactiver soi-même ou de supprimer le dernier administrateur actif.
- Page « Mon profil » : changement de son propre mot de passe.

### 🚚 Fournisseurs
- Fiche complète : code auto (`FRN-0001`), raison sociale, **matricule fiscal tunisien** (format `1234567/A/M/000`), contact, adresse, **gouvernorat** (liste des 24), spécialité artisanale.
- Recherche, filtres actif/inactif, désactivation au lieu de suppression si le fournisseur a un historique.

### 📦 Produits & catégories
- **Fiche article simple**, la même à l'ajout et à la modification : **N° automatique** (`PRD-00001`), **nom**, **catégorie**, **description**, **couleur** et **design**.
- En modification, la fiche affiche aussi en lecture seule ce qui vient des achats et des ventes : **fournisseur**, **coût unitaire (CMUP)** et **stock**. Modifier la fiche ne les change jamais.
- La **liste des articles** affiche seulement N°, nom, description, catégorie, couleur et design. Coûts, prix, stock et état dépendent des achats : ils se consultent dans **État du stock** et dans la fiche article.
- Couleur et design apparaissent aussi dans la FactBox, la recherche et le choix des articles dans les ventes et les achats (pour distinguer les variantes).
- Le prix de vente de la fiche n'est qu'une **proposition** : à la vente, le prix unitaire est saisi sur chaque ligne.
- Prix d'achat HT, prix de vente HT, **TVA (19 %, 13 %, 7 %, 0 %)**, calcul automatique du **prix TTC** et de la **marge**.
- Pas de stock de sécurité : l'état du stock est **Disponible** (stock > 0) ou **Rupture** (stock à 0). Un nouvel article commence à **0** (Rupture) : son stock arrive par un achat.
- Recherche paginée côté serveur, tri, filtres par catégorie / actif (les articles à 0 se voient dans État du stock → « En rupture »).

### 🛒 Module Achats
- Même principe que les ventes : **pas de statut**, tout achat saisi est **réceptionné** dès sa validation.
- Menu Achats : **Nouvel achat**, **Factures d'achat**, **Achats du jour**, Fournisseurs.
- Facture d'achat (`ACH-2026-00001`) multi-lignes : **Quantité · Prix unitaire · Montant de ligne**, et un seul **Montant total** (pas de TVA, ni HT / TTC, ni réduction).
- `Montant de ligne = PU × Qté`.
- À la validation : entrée en stock automatique + recalcul du **CMUP** (coût moyen unitaire pondéré) sur le coût net de la ligne.
- Liste des factures d'achat : vues Tous / Aujourd'hui / 7 jours / 30 jours / Ce mois-ci, filtre fournisseur et dates, FactBox détails.
- Suppression (admin), pour corriger une erreur : ses écritures « Entrée achat » sont retirées et les articles **sortent du stock**. Refusée si ces articles ont déjà été vendus.
- Facture d'achat imprimable (en-tête boutique, fournisseur, montant en lettres, zones de signature).

### 📊 Module Stock
- État du stock : valeur au coût (CMUP) et au prix de vente, nombre d'articles, alertes, ruptures.
- **Deux types d'écriture seulement** : **Entrée achat (+)** à chaque facture d'achat, **Sortie vente (−)** à chaque vente. Pas d'ajustement manuel.
- **Écritures de stock** : date, type, document d'origine (lien vers la facture), article, quantité (+/−), stock avant → après, utilisateur. Vues « Entrées achat » / « Sorties vente », filtres par type, période et article.
- Le stock d'un article est toujours égal à la somme de ses écritures ; supprimer une vente ou un achat retire ses écritures et recalcule le journal.
- Verrou optimiste (`@Version`) sur les produits pour éviter les incohérences en cas d'accès simultanés.

### 💳 Module Ventes (boutique)
- **Vente au comptoir** : lignes saisies par n° d'article (lookup) ou via « Sélectionner des articles », quantités, **prix unitaire saisi par l'utilisateur** (proposé à partir du prix de vente de l'article, obligatoire et supérieur à 0), **sans réduction** (montant de ligne = quantité × prix unitaire), mode de paiement (espèces, carte, chèque, virement), contrôle du stock disponible.
- Au choix d'un article (liste de recherche ou « Sélectionner des articles »), le **fournisseur** et le **coût unitaire** (CMUP) s'affichent à côté du prix de vente ; ils sont rappelés sous la description de la ligne (à l'écran seulement, pas sur la facture imprimée).
- Le fournisseur d'un article ajouté sans fournisseur est renseigné automatiquement par son **premier achat**.
- **Pas de statut ni de vente en attente** : toute vente enregistrée est validée et le stock est déduit immédiatement.
- **Lignes simples** : Quantité · Prix unitaire · Montant de ligne = quantité × prix unitaire (pas de réduction sur les ventes).
- **Prix TTC (TVA incluse)** : comme le prix affiché en boutique ; seul le **Montant total** (= somme des montants de ligne) est affiché. La TVA est calculée en interne pour les statistiques.
- **Facture** `FAC-2026-00001` imprimable : lignes, **montant total**, **« Arrêtée la présente facture à la somme de … »**.
- Suppression (admin), pour corriger une erreur : ses écritures « Sortie vente » sont retirées et les articles **reviennent en stock**.
- Historique des ventes : vues par période (aujourd'hui, 7 j, 30 j), recherche, FactBox avec lignes et totaux.

### 📈 Tableau de bord
- Bandeau d'accueil : date, salutation, actualités du jour qui défilent, boutons **Nouvelle vente** / **Nouvel achat**.
- 5 cartes d'indicateurs : **ventes du mois** (tendance vs mois précédent + courbe 30 jours), **achats du mois** (montant, factures, pièces entrées), **gain net du mois** (ventes − achats, en vert ou en rouge, écart avec le mois précédent), **ventes du jour** (CA, panier moyen), **valeur du stock** (articles en rupture).
- **Gain net = ventes − achats** : ventes = montant TTC encaissé, achats = montant payé aux fournisseurs.
- Graphique **Chart.js** des 30 derniers jours : **ventes** et **achats** jour par jour (barres) et **gain net cumulé** (courbe), avec les totaux de la période.
- Carte **Bilan** : ventes, achats, gain net et marge (gain / ventes) pour **ce mois**, **cette année** ou **depuis le début**.
- Ventes par catégorie (anneau + légende en %), top 5 des articles vendus, dernières ventes.
- Derniers achats, **activité du stock** (entrées / sorties du mois et dernières écritures), articles en rupture (stock à 0 + bouton « Acheter »).

### ⚙️ Administration : gestion de l'application
- Écran **Administration → Paramètres de l'application** (administrateur) : **logo**, **nom**, **description** de la boutique et coordonnées imprimées sur les factures : **matricule fiscal**, **email** et **téléphone**.
- Le logo importé (PNG, JPEG ou GIF, 5 Mo max.) est redimensionné automatiquement et stocké en base ; bouton « Logo par défaut » pour revenir au logo DarCraft.
- Le nom et le logo sont utilisés partout : barre d'application, barre de navigation, page de connexion, titre et icône de l'onglet.
- L'**en-tête des factures de vente et d'achat imprimées (PDF)** reprend le logo, le nom, la description, le matricule fiscal, le téléphone et l'email ; un aperçu s'affiche à côté du formulaire. Un champ laissé vide n'est pas imprimé.

### 📊 Reporting (Power BI)
- Menu **Reporting** (administrateur), à côté de Stock : **Dashboard Achat** et **Dashboard Vente**.
- Les deux pages sont vides pour l'instant : le cadre de la page accueillera les tableaux de bord **Power BI** (`darcraft-frontend/src/app/features/reporting/`).

### 🌍 Langues : français / anglais
- Toute l'application existe en **français** et en **anglais** : menus, pages, formulaires, messages, factures imprimées, montant en toutes lettres, titres des onglets.
- Sélecteur **FR / EN** : page de connexion, menu Paramètres (roue dentée), menu du profil (avatar) et page « Mon profil ». Le choix est mémorisé dans le navigateur.
- Les **dates, nombres et montants** suivent la langue : `1 234,500 DT` en français, `1,234.500 DT` en anglais.
- Les **messages du backend** (erreurs, contrôles de saisie) sont traduits selon l'en-tête `Accept-Language` envoyé par l'application.
- Les **données saisies** (noms des articles, fournisseurs, remarques…) restent telles qu'elles ont été saisies.
- Fonctionnement : le texte français sert de clé ; le dictionnaire anglais est dans `darcraft-frontend/src/app/core/i18n/en.ts` (côté serveur : `common/i18n/Messages.java`). Un texte sans traduction reste en français et est signalé dans la console en développement.

---

## 👥 Rôles et permissions

L'**employé** ne voit que les **ventes**, les **factures d'achat** (consultation, sans saisie de nouvel achat), les **fournisseurs**, les **articles**, les **catégories** et l'**état du stock**. Il arrive directement sur les factures d'achat ; le tableau de bord, les écritures de stock et l'administration lui sont masqués.

| Fonctionnalité | ADMIN | EMPLOYE |
|---|:---:|:---:|
| Tableau de bord | ✅ | ❌ |
| Ventes : consulter, enregistrer (validation immédiate), imprimer | ✅ | ✅ |
| Ventes : supprimer (articles remis en stock) | ✅ | ❌ |
| Achats : consulter, imprimer | ✅ | ✅ |
| Achats : enregistrer un nouvel achat (entrée en stock immédiate) | ✅ | ❌ |
| Achats : supprimer (sortie du stock) | ✅ | ❌ |
| Fournisseurs, articles, catégories : consulter | ✅ | ✅ |
| Fournisseurs, articles, catégories : créer / modifier / supprimer | ✅ | ❌ |
| Stock : état du stock et alertes | ✅ | ✅ |
| Stock : écritures de stock (journal) | ✅ | ❌ |
| Reporting : Dashboard Achat, Dashboard Vente | ✅ | ❌ |
| Gestion des utilisateurs | ✅ | ❌ |
| Paramètres de l'application (logo, nom, description, MF, email, téléphone) | ✅ | ❌ |

Les droits sont appliqués **côté serveur** (`@PreAuthorize`, règles d'URL Spring Security : un employé reçoit `403` sur `/api/dashboard`, `/api/stock/mouvements` et `POST /api/achats`) et reflétés **côté client** (menus, boutons, recherche, `adminGuard`, page d'accueil selon le rôle).

---

## 🧱 Stack technique

| Couche | Technologies |
|---|---|
| Backend | Java 17, **Spring Boot 4.1**, Spring Web MVC, Spring Data JPA (Hibernate 7), Spring Security + OAuth2 Resource Server (JWT), Bean Validation, Lombok |
| Base de données | **MySQL 8** (ou MariaDB / XAMPP) |
| Frontend | **Angular 21** (standalone components, signals, zoneless, nouveau control flow `@if/@for`), Reactive Forms, RxJS, **Chart.js**, Bootstrap Icons |
| Outils | Maven Wrapper, Angular CLI, npm |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Navigateur] -->|HTTP :4200| A[Angular 21<br/>SPA]
    A -->|REST JSON + Bearer JWT<br/>:8080/api| C[Controllers<br/>Spring MVC]
    C --> S[Services<br/>règles métier, transactions]
    S --> R[Repositories<br/>Spring Data JPA]
    R --> DB[(MySQL<br/>darcraft_erp)]
    SEC[Spring Security<br/>JWT HS256 + rôles] -.filtre.-> C
```

Backend organisé **par module métier** (package-by-feature) :

```
tn.darcraft.erp
├── common        → BaseEntity, calculs monétaires (Montants), pagination, numérotation, gestion des erreurs
├── config        → SecurityConfig (JWT, CORS), DataInitializer (données de démo), paramètres boutique
├── security      → AuthController / AuthService (login), TokenService, utilisateur courant
├── utilisateur   → Utilisateur, Role (ADMIN, EMPLOYE)
├── fournisseur   → Fournisseur
├── produit       → Produit, Categorie
├── stock         → MouvementStock, TypeMouvement, StockService (point d'entrée unique du stock)
├── achat         → CommandeAchat, LigneCommandeAchat, AchatService (entrée en stock + CMUP)
├── vente         → Vente, LigneVente, VenteService (sortie de stock, prix TTC saisi)
└── dashboard     → indicateurs et statistiques
```

Chaque module suit le schéma **Entity → Repository → Service → Controller**, avec des **DTO** (`record` Java) pour les requêtes/réponses.

---

## 🗄️ Modèle de données

```mermaid
erDiagram
    UTILISATEUR ||--o{ VENTE : "vend"
    UTILISATEUR ||--o{ COMMANDE_ACHAT : "saisit"
    UTILISATEUR ||--o{ MOUVEMENT_STOCK : "effectue"
    FOURNISSEUR ||--o{ COMMANDE_ACHAT : "reçoit"
    FOURNISSEUR ||--o{ PRODUIT : "fournit"
    CATEGORIE ||--o{ PRODUIT : "classe"
    COMMANDE_ACHAT ||--|{ LIGNE_COMMANDE_ACHAT : "contient"
    PRODUIT ||--o{ LIGNE_COMMANDE_ACHAT : "commandé"
    VENTE ||--|{ LIGNE_VENTE : "contient"
    PRODUIT ||--o{ LIGNE_VENTE : "vendu"
    PRODUIT ||--o{ MOUVEMENT_STOCK : "trace"

    UTILISATEUR {
        string username UK
        string email UK
        enum role
        boolean actif
    }
    FOURNISSEUR {
        string code UK
        string raisonSociale
        string matriculeFiscal
        string gouvernorat
    }
    CATEGORIE {
        string nom UK
    }
    PRODUIT {
        string reference UK
        decimal prixAchatHT
        decimal prixVenteHT
        decimal tauxTva
        int quantiteStock
    }
    COMMANDE_ACHAT {
        string numero UK
        date dateCommande
        enum statut
        decimal totalTTC
    }
    VENTE {
        string numero UK
        datetime dateVente
        enum modePaiement
        decimal timbreFiscal
        decimal totalTTC
    }
    MOUVEMENT_STOCK {
        enum type
        int quantite
        int stockAvant
        int stockApres
        string referenceDocument
    }
```

Les tables sont **générées automatiquement** par Hibernate (`spring.jpa.hibernate.ddl-auto=update`) au premier démarrage.

---

## ⚖️ Règles métier

| Règle | Détail |
|---|---|
| Monnaie | Dinar tunisien, **3 décimales (millimes)**, arrondi `HALF_UP` identique côté serveur et client |
| Ligne de vente | Prix TTC saisi : `Montant de ligne = PU × Qté` (pas de réduction) ; part HT = montant / (1 + taux TVA) |
| Ligne d'achat | `Montant de ligne = PU × Qté`, sans TVA ni réduction ; montant total = somme des lignes |
| Montant total | Somme des montants de ligne. Droit de timbre désactivé par défaut (`darcraft.vente.timbre-fiscal=0.000`, mettre `1.000` pour l'ajouter) |
| CMUP | À l'enregistrement de l'achat : `(stock × coût actuel + qté achetée × coût net) / (stock + qté achetée)`, coût net = montant de ligne / qté |
| Stock | Ne change **que** par une écriture : **Entrée achat (+)** ou **Sortie vente (−)** ; jamais négatif ; stock = somme des écritures |
| Numérotation | Séquences annuelles sans doublon (verrou `SELECT … FOR UPDATE`) : `FAC-2026-00001`, `ACH-2026-00001` ; codes `FRN-0001`, `CLT-0001`, `PRD-00001` |
| Historique | Un fournisseur / produit avec historique ne peut pas être supprimé → il est **désactivé** |
| Facture | La désignation et la référence du produit sont **copiées** dans la ligne (la facture reste fidèle même si le produit change) |

---

## ⚙️ Prérequis

| Outil | Version |
|---|---|
| JDK | **17** ou plus |
| Node.js | 20.19+ / 22+ (testé avec 24) |
| Angular CLI | 21 (`npm i -g @angular/cli`) — optionnel, `npx ng` suffit |
| MySQL | 8.x, **ou** MariaDB via **XAMPP**, **ou** Docker |

Maven n'est pas nécessaire : le projet inclut le **Maven Wrapper** (`mvnw` / `mvnw.cmd`).

---

## 🚀 Installation et lancement

### 1. Base de données

**Option A — XAMPP** : ouvrez le panneau XAMPP et démarrez **MySQL** (utilisateur `root`, mot de passe vide par défaut).

**Option B — Docker** (à la racine du projet) :

```powershell
docker compose up -d
```

> La base `darcraft_erp` est créée automatiquement (`createDatabaseIfNotExist=true`). Avec Docker, le mot de passe root est `root` : définissez `DB_PASSWORD` (voir étape 2).

### 2. Backend (Spring Boot — port 8080)

```powershell
cd darcraft-backend
```

```powershell
.\mvnw.cmd spring-boot:run
```

Sous Linux / macOS : `./mvnw spring-boot:run`.

Si votre MySQL a un mot de passe (ex. Docker) :

```powershell
$env:DB_PASSWORD = "root"; .\mvnw.cmd spring-boot:run
```

Au **premier démarrage**, les tables et les **données de démonstration** sont créées : 3 utilisateurs, 8 catégories, 9 fournisseurs, 25 produits artisanaux, un **achat de stock d'ouverture** par fournisseur, 5 réassorts récents et ~45 jours d'historique de ventes.

### 3. Frontend (Angular — port 4200)

```powershell
cd darcraft-frontend
```

```powershell
npm install
```

```powershell
npm start
```

Ouvrez **http://localhost:4200**.

### 🔑 Comptes de démonstration

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `admin` | `admin123` |
| Employé | `employe` | `employe123` |
| Employé | `yassine` | `employe123` |

> ⚠️ Changez ces mots de passe (page **Mon profil**) avant toute utilisation réelle. Pour démarrer avec une base vide (seul le compte `admin` est créé), mettez `darcraft.demo-data=false` **avant** le premier lancement.

Pour **réinitialiser** les données de démonstration : supprimez la base `darcraft_erp` (phpMyAdmin ou `DROP DATABASE darcraft_erp;`) puis relancez le backend.

---

## 🔧 Configuration

Fichier : `darcraft-backend/src/main/resources/application.properties`

| Propriété | Défaut | Rôle |
|---|---|---|
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/darcraft_erp…` | Connexion MySQL |
| `spring.datasource.username` / `password` | `${DB_USERNAME:root}` / `${DB_PASSWORD:}` | Identifiants (variables d'environnement) |
| `darcraft.security.jwt-secret` | `${JWT_SECRET:…}` | Clé de signature JWT (≥ 32 caractères) — **à changer en production** |
| `darcraft.security.jwt-expiration-hours` | `8` | Durée de validité du jeton |
| `darcraft.security.cors-origins` | `http://localhost:4200` | Origines autorisées (frontend) |
| `darcraft.demo-data` | `true` | Injection des données de démonstration au 1er démarrage |
| `darcraft.vente.timbre-fiscal` | `0.000` | Droit de timbre ajouté à chaque vente (TND), 0 = désactivé |
| `spring.servlet.multipart.max-file-size` | `5MB` | Taille maximale du logo importé |
| `darcraft.societe.*` | DarCraft, +216…, MF de démo | Valeurs initiales (nom, description, téléphone, email, MF), copiées une seule fois dans les Paramètres de l'application |

Frontend : l'URL de l'API se trouve dans `darcraft-frontend/src/environments/environment*.ts`.

---

## 🌐 API REST

Toutes les routes (sauf `/api/auth/login`) exigent l'en-tête `Authorization: Bearer <jeton>`.
Les erreurs sont renvoyées au format `{ status, error, message, path, errors }`, avec des messages en français par défaut ou en anglais si la requête envoie `Accept-Language: en`.

| Méthode | URL | Description | Rôle |
|---|---|---|---|
| POST | `/api/auth/login` | Connexion → jeton JWT + profil | public |
| GET | `/api/auth/me` | Profil de l'utilisateur connecté | tous |
| PUT | `/api/auth/mot-de-passe` | Changer son mot de passe | tous |
| GET/POST | `/api/utilisateurs` | Lister / créer | ADMIN |
| PUT/DELETE | `/api/utilisateurs/{id}` | Modifier / supprimer | ADMIN |
| PATCH | `/api/utilisateurs/{id}/actif` | Activer / désactiver | ADMIN |
| PUT | `/api/utilisateurs/{id}/mot-de-passe` | Réinitialiser le mot de passe | ADMIN |
| GET | `/api/fournisseurs?q=&actif=` | Rechercher | tous |
| POST/PUT/DELETE/PATCH | `/api/fournisseurs[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/categories` | Lister (avec nombre de produits) | tous |
| POST/PUT/DELETE | `/api/categories[/{id}]` | Gérer | ADMIN |
| GET | `/api/produits?q=&categorieId=&actif=&enRupture=&page=&size=&tri=&sens=` | Recherche paginée | tous |
| GET | `/api/produits/selection` | Produits actifs (lignes de vente et d'achat) | tous |
| POST/PUT/DELETE/PATCH | `/api/produits[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/stock/resume` | Valorisation et compteurs | tous |
| GET | `/api/stock/alertes` | Produits en rupture (stock à 0) | tous |
| GET | `/api/stock/mouvements?q=&produitId=&type=&du=&au=&page=` | Écritures de stock (`type` = `ENTREE_ACHAT` ou `SORTIE_VENTE`) | ADMIN |
| GET | `/api/achats?q=&fournisseurId=&du=&au=&page=` | Factures d'achat paginées | tous |
| GET | `/api/achats/{id}` | Détail d'un achat | tous |
| POST | `/api/achats` | Enregistrer un achat → entrée en stock + CMUP | ADMIN |
| DELETE | `/api/achats/{id}?motif=` | Supprimer un achat → sortie du stock | ADMIN |
| GET | `/api/ventes?q=&du=&au=&page=` | Ventes paginées | tous |
| GET | `/api/ventes/{id}` | Détail d'une vente | tous |
| POST | `/api/ventes` | Enregistrer une vente (validée, stock déduit) | tous |
| DELETE | `/api/ventes/{id}?motif=` | Supprimer → écritures retirées, articles remis en stock | ADMIN |
| GET | `/api/dashboard` | Indicateurs du tableau de bord (ventes, achats et totaux pour le gain net) | ADMIN |
| GET | `/api/parametres` | Coordonnées de la boutique pour les factures (nom, description, MF, email, téléphone) | tous |
| GET | `/api/application` · `/api/application/logo` | Nom, description et logo de l'application | public |
| PUT | `/api/application` | Modifier le nom, la description, le MF, l'email et le téléphone | ADMIN |
| POST / DELETE | `/api/application/logo` | Importer un logo (PNG, JPEG, GIF) / revenir au logo par défaut | ADMIN |

Exemple :

```powershell
curl.exe -X POST http://localhost:8080/api/auth/login -H "Content-Type: application/json" -d '{\"username\":\"admin\",\"password\":\"admin123\"}'
```

---

## 📁 Structure du projet

```
PFE_WissemChamakhi/
├── README.md
├── docker-compose.yml               # MySQL 8 optionnel
├── darcraft-backend/                # API Spring Boot
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/tn/darcraft/erp/   # modules métier (voir Architecture)
│       ├── main/resources/application.properties
│       └── test/java/…                  # tests unitaires (calculs, CMUP)
└── darcraft-frontend/               # SPA Angular
    ├── angular.json
    └── src/
        ├── environments/            # URL de l'API
        ├── styles.scss              # design system (couleurs, tableaux, formulaires, impression)
        └── app/
            ├── core/                # modèles, services HTTP, intercepteur JWT, guards, utilitaires,
            │                        # i18n/ (traduction FR / EN : pipe « t », dictionnaire anglais)
            ├── shared/              # FastTab, FactBox, cues, lookup d'articles, « Sélectionner des articles »,
            │                        # dialogues, pagination, badges, pipe TND, logo, notifications, sélecteur de langue
            ├── layout/              # barre d'application + barre de navigation + recherche Alt+Q
            └── features/            # auth, dashboard, ventes, achats, fournisseurs,
                                     # produits, stock, utilisateurs, profil
```

---

## 🧪 Tests et build

```powershell
cd darcraft-backend; .\mvnw.cmd test
```

Tests unitaires des calculs monétaires (HT, montant de ligne, TVA, TTC, arrondi au millime), du CMUP et des messages FR / EN de l'API.

```powershell
cd darcraft-frontend; npx ng build
```

Build de production dans `darcraft-frontend/dist/darcraft-frontend/browser`.

```powershell
cd darcraft-backend; .\mvnw.cmd clean package
```

Génère le JAR exécutable `target/darcraft-backend-0.0.1-SNAPSHOT.jar` (`java -jar …`).

---

## 🛠️ Dépannage

| Problème | Solution |
|---|---|
| `Communications link failure` au démarrage du backend | MySQL n'est pas démarré (XAMPP / Docker) ou le port 3306 est différent |
| `Access denied for user 'root'` | Définir `DB_PASSWORD` avec le bon mot de passe |
| Le frontend affiche « Serveur injoignable » | Démarrer le backend (port 8080) |
| Erreur CORS dans le navigateur | Le frontend doit tourner sur `http://localhost:4200` ou ajouter l'origine dans `darcraft.security.cors-origins` |
| Session expirée | Le jeton JWT dure 8 h : se reconnecter |

---

## 🔭 Pistes d'amélioration

- Réception partielle des commandes et retours fournisseurs.
- Avoirs (notes de crédit) au lieu de la suppression de facture, export comptable.
- Paiements multiples / échéancier.
- Codes-barres / QR sur les étiquettes produits et lecture au comptoir.
- Photos des articles, catalogue multi-boutiques.
- Export PDF / Excel des états (stock, ventes) et rapports mensuels.
- Tests d'intégration (Testcontainers) et pipeline CI.

---

<div align="center">

**DarCraft** — *L'artisanat tunisien authentique, géré avec un vrai ERP.* 🇹🇳

</div>
