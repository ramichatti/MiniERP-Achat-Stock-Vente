<div align="center">

# 🏺 DarCraft — Mini-ERP pour boutique d'artisanat tunisien

**Achats · Stock · Ventes (boutique) · Charges & salaires · Utilisateurs · Fournisseurs · Produits**

Spring Boot 4 · Angular 21 · MySQL · JWT

</div>

---

## 📌 Présentation

**DarCraft** est un mini-ERP web destiné à une boutique d'artisanat tunisien (poterie de Nabeul et de Sejnane, tapis de Kairouan, cuivre de la Médina, bijoux en argent de Djerba, bois d'olivier de Sfax…).

L'application couvre le cycle complet **fournisseur → stock → vente au comptoir** :

1. **Achats** : l'utilisateur saisit la facture du fournisseur ; à la validation, les articles entrent **immédiatement** en stock (avec recalcul du coût moyen pondéré). Pas de statut, comme pour les ventes.
2. **Stock** : il ne bouge que de trois façons, **+ à chaque achat** (« Entrée achat »), **− à chaque vente** (« Sortie vente ») et **− pour un article cassé en magasin** (« Sortie casse ») ; chaque écriture est tracée dans le journal ; deux états seulement : **Disponible** ou **Rupture** (stock à 0) ; valorisation.
3. **Ventes (local)** : vente au comptoir validée immédiatement, prix unitaire TTC saisi sur chaque ligne (sans réduction), **montant total = somme des lignes**, **montant en toutes lettres**, impression A4.

L'interface reprend les codes de **Microsoft Dynamics 365 Business Central** (voir la section Interface ci-dessous).

Le projet est réalisé dans le cadre d'un **Projet de Fin d'Études (PFE)**.

---

## 🖥️ Interface (style Business Central)

| Élément Business Central | Dans DarCraft |
|---|---|
| **Barre unique** (blanche, une seule ligne) | Logo et nom · menus Tableau de bord · Ventes · Achats · Stock (badge = articles à commander) · **Charges** (administrateur) · Reporting · Administration · recherche (**Alt+Q** / Ctrl+K) · notifications · profil. Sur téléphone, les menus se replient derrière le bouton ☰ |
| **Recherche « Que voulez-vous faire ? »** | Pages et tâches, **articles** (SKU, code-barres, nom, catégorie, avec le stock) et **factures** de vente et d'achat trouvées sur le serveur (n°, date, montant), texte saisi surligné, accents ignorés, raccourcis clavier ↑ ↓ Entrée Échap |
| **Notifications** | Articles en **rupture** (rouge) ou **sous le seuil** (jaune), avec la **date** de la dernière écriture de stock (« 15:09 », « Hier », « 29/11 ») |
| **Menu du profil** | Avatar, nom, e-mail, rôle, dernière connexion · Mon profil · Changer le mot de passe · Paramètres de l'application (administrateur) · langue FR / EN · Se déconnecter |
| **Tableau de bord** | « Role Center » sobre : titre et salutation, 8 tuiles d'indicateurs (dont **charges** et **casses** du mois), graphique ventes / achats, bilan avec **résultat du mois**, 6 listes courtes |
| **Connexion** | Page d'entrée (`/`) simple : fond gris neutre, carte blanche centrée avec le logo, champs soulignés, bouton « Se connecter » à droite, langue en pied de page. Après connexion : tableau de bord (administrateur) ou factures d'achat (employé) |
| **Pages de liste** | Barre de commandes (Nouveau, Modifier, Supprimer…), recherche, **vues** (Aujourd'hui, 7 jours, En rupture…), filtres, grille avec ligne sélectionnée |
| **FactBox** | Volet de droite contextuel : détails de l'article, du fournisseur, lignes et totaux du document sélectionné |
| **Fiches / documents** | **FastTabs** repliables (Général, Lignes, Paiement…), champs à **pointillés**, totaux en bas des lignes |
| **Lignes de document** | Saisie par **SKU**, nom ou **scan du code-barres** (douchette) avec **liste de recherche** (lookup), action **« Sélectionner des articles »** (choix multiple avec quantités) |
| **Boîtes de dialogue** | Boutons **OK / Annuler**, confirmations **Oui / Non** |

Police Segoe UI, couleur d'accent sarcelle, interface responsive (tablette et téléphone).

**Logo et nom par défaut** : `LogoEntrepriseName.png` (racine du projet) est le logo par défaut ; son emblème est décliné dans `darcraft-frontend/public/` en `logo.png` (256 px), `logo-128.png`, `favicon.png` et `apple-touch-icon.png`. Le nom par défaut de l'application est **Entreprise Name** (`darcraft.societe.nom`). Logo et nom apparaissent dans la barre, sur la page de connexion, en favicon et en en-tête des factures imprimées ; l'administrateur peut les changer (Administration → Paramètres de l'application).

---

## ✨ Fonctionnalités

### 🔐 Authentification & utilisateurs
- Connexion sécurisée par **jeton JWT** (HMAC-SHA256, expiration 8 h), mots de passe chiffrés **BCrypt**.
- Rôles : **`ADMIN`** et **`EMPLOYE`** (enum `Role`).
- Gestion des comptes (admin) : création, modification, activation/désactivation, réinitialisation du mot de passe, suppression.
- Garde-fous : impossible de se désactiver soi-même ou de supprimer le dernier administrateur actif.
- Page **Mes paramètres** (fiche façon Business Central) : onglets **Général** (nom, rôle, e-mail, téléphone, état, commission), **Paramètres régionaux** (langue, devise TND, format de date, fuseau horaire) et **Mot de passe** (afficher les mots de passe, indicateur de force Faible / Moyen / Bon) ; volet de droite avec dernière connexion, date de création du compte et **accès** du rôle.

### 🚚 Fournisseurs
- Fiche complète : code auto (`FRN-0001`), raison sociale, **matricule fiscal tunisien** (format `1234567/A/M/000`), contact, adresse, **gouvernorat** (liste des 24), spécialité artisanale.
- Recherche, filtres actif/inactif, **date d'ajout** dans la liste, désactivation au lieu de suppression si le fournisseur a un historique.

### 📦 Produits & catégories
- **Fiche article**, la même à l'ajout et à la modification : **N° automatique** (`PRD-00001`), **nom**, **catégorie** et **sous-catégorie** (facultative, parmi celles de la catégorie choisie), **fournisseur**, **description**, **couleur**, **design**, **code-barres EAN-13** et **seuil de quantité**.
- En modification, la fiche affiche aussi en lecture seule le **SKU**, la **date d'ajout**, le **coût unitaire (CMUP)** et le **stock**. Coût et stock viennent des achats et des ventes : modifier la fiche ne les change jamais.
- **SKU** calculé à partir de la fiche : `NOM-DESIGN-FOURNISSEUR-N°`, chaque partie abrégée (un mot → ses 3 premières lettres, plusieurs mots → initiales des 3 premiers ; accents, petits mots et mesures ignorés). Exemple : *Plat décoratif Nabeul* / *Floral* / *Atelier Céramique Nabeul* / `PRD-00001` → `PDN-FLO-ACN-00001`. Le n° de l'article le rend unique.
- **Code-barres EAN-13** : saisi (13 chiffres, chiffre de contrôle vérifié, unique) ou, laissé vide, attribué automatiquement : `619` (préfixe GS1 de la Tunisie) + identifiant de l'article sur 9 chiffres + chiffre de contrôle. Au démarrage, les articles sans code-barres en reçoivent un et les codes `200…` de l'ancienne version sont remplacés par leur équivalent `619…` ; un code saisi n'est jamais modifié.
- **Seuil de quantité** (quantité de sécurité, 0 par défaut) : quand le stock descend à ce niveau, l'article est signalé **avant la rupture** (badge « Alerte », notifications, page **À commander**).
- Dans toutes les tables (articles, état du stock, écritures, lignes de vente et d'achat, factures imprimées, À commander, sélection d'articles), l'article est identifié par son **SKU** ; le n° interne `PRD-…` n'est plus affiché.
- La **liste des articles** affiche SKU, code-barres, nom, description, catégorie, fournisseur, couleur, design, seuil de quantité et **date d'ajout** (triable). Coûts, prix et stock se consultent dans **État du stock** et dans la fiche article.
- La FactBox reprend le SKU, le code-barres, la date d'ajout et le seuil. Couleur et design apparaissent aussi dans la recherche et le choix des articles dans les ventes et les achats (pour distinguer les variantes).
- Le **prix vendeur** (prix de vente TTC de l'article) est fixé à l'achat ; à la vente, il ne sert que de repère : le prix unitaire est saisi sur chaque ligne.
- Prix d'achat HT, prix de vente HT, **TVA (19 %, 13 %, 7 %, 0 %)**, calcul automatique du **prix TTC** et de la **marge**.
- État du stock : **Disponible** (stock > 0) ou **Rupture** (stock à 0). Un nouvel article commence à **0** (Rupture) : son stock arrive par un achat.
- Recherche paginée côté serveur (Articles et État du stock) par **SKU, nom ou catégorie / sous-catégorie**, tri, filtres par catégorie / actif (les articles à 0 se voient dans État du stock → « En rupture »). Le SKU n'est pas stocké : la recherche calcule celui de chaque article (`RechercheSku`).
- **Catégories et sous-catégories** (page Catégories) : liste hiérarchique (chaque catégorie se déplie sur ses sous-catégories) avec le nombre d'articles et la date d'ajout. Le nom d'une sous-catégorie est unique dans sa catégorie ; elle ne peut être supprimée, ni changer de catégorie, tant que des articles y sont rattachés. Supprimer une catégorie sans article supprime aussi ses sous-catégories.

### 🛒 Module Achats
- Même principe que les ventes : **pas de statut**, tout achat saisi est **réceptionné** dès sa validation.
- Menu Achats : **Nouvel achat**, **Factures d'achat**, Fournisseurs (les achats du jour se filtrent dans la liste : vue « Aujourd'hui »).
- Recherche des factures d'achat par n°, fournisseur, ou par un article des lignes (**SKU, code-barres, nom, catégorie**).
- Facture d'achat (`ACH-2026-00001`) multi-lignes : **Quantité · Prix unitaire · Montant de ligne · Prix vendeur** (facultatif), et un seul **Montant total** (pas de TVA, ni HT / TTC, ni réduction).
- `Montant de ligne = PU × Qté`.
- Les lignes sont identifiées par le **SKU** de l'article (saisie, détail et facture imprimée). Une fois le fournisseur choisi, seuls **ses articles** sont proposés (liste de recherche et « Sélectionner des articles »).
- **Prix vendeur** (TTC, facultatif) : proposé à partir du prix de vente actuel de l'article ; à la validation, il devient son prix de vente, affiché comme repère dans les ventes.
- À la validation : entrée en stock automatique + recalcul du **CMUP** (coût moyen unitaire pondéré) sur le coût net de la ligne.
- Liste des factures d'achat : vues Tous / Aujourd'hui / 7 jours / 30 jours / Ce mois-ci, filtre fournisseur et dates, FactBox détails.
- Suppression (admin), pour corriger une erreur : ses écritures « Entrée achat » sont retirées et les articles **sortent du stock**. Refusée si ces articles ont déjà été vendus.
- Facture d'achat imprimable (en-tête boutique, fournisseur, montant en lettres, zones de signature).

### 📊 Module Stock
- État du stock : valeur au coût (CMUP) et au prix de vente, nombre d'articles, alertes, ruptures ; colonne **Seuil**, stock mis en évidence quand il est au seuil ou en dessous.
- **Alertes** : articles actifs en rupture ou au seuil de quantité (ou en dessous). La cloche de la barre les liste (**rupture en rouge**, **sous le seuil en jaune**) avec la **date de l'alerte** (dernière écriture de stock, ou création de l'article s'il n'a jamais été approvisionné) et un lien vers l'article.
- Page **À commander** (menu Stock, badge = nombre d'alertes sur « Stock » et à côté du lien), façon Business Central :
  - articles en rupture ou au seuil, **regroupés par fournisseur** (« Sans fournisseur » en dernier, avec un rappel de le renseigner dans la fiche) ; vues Tous / En rupture / Seuil atteint, filtre fournisseur, recherche (article, SKU, fournisseur) ;
  - **quantité suggérée** = seuil − stock + 1 (au moins 1), modifiable par l'administrateur (bouton « Quantités suggérées » pour revenir aux valeurs proposées) ; total des pièces et **coût estimé** au CMUP (administrateur) ;
  - **bon de commande** par fournisseur (n° `BC-AAAAMMJJ-FRN-0001`), imprimé ou enregistré en PDF depuis le navigateur : articles et quantités, total des pièces, zones de signature.
- **Trois types d'écriture seulement** : **Entrée achat (+)** à chaque facture d'achat, **Sortie vente (−)** à chaque vente, **Sortie casse (−)** pour un article cassé en magasin. Pas d'autre ajustement manuel.
- **Déclarer une casse** (administrateur ; État du stock, Écritures de stock ou menu Stock) : article (la ligne sélectionnée ou la liste de recherche), quantité cassée (au plus le stock disponible) et **motif obligatoire** ; la **perte estimée** (quantité × CMUP) s'affiche avant validation. L'écriture reçoit un n° `CAS-2026-00001` ; le coût unitaire (CMUP) ne change pas.
- **Annuler la casse** (Écritures de stock, ligne « Sortie casse » sélectionnée) : pour corriger une erreur, l'écriture est retirée et l'article revient en stock.
- **Écritures de stock** : date, type, document d'origine (lien vers la facture), article, quantité (+/−), stock avant → après, motif, utilisateur. Vues « Entrées achat » / « Sorties vente » / « Sorties casse », filtres par type, période et article, recherche par SKU, code-barres, article, catégorie ou n° de document ; ouverture directe filtrée (`/stock/mouvements?type=SORTIE_CASSE`).
- Le stock d'un article est toujours égal à la somme de ses écritures ; supprimer une vente ou un achat, ou annuler une casse, retire ses écritures et recalcule le journal.
- Verrou optimiste (`@Version`) sur les produits pour éviter les incohérences en cas d'accès simultanés.

### 💳 Module Ventes (boutique)
- **Vente au comptoir** : lignes saisies par **SKU ou nom** (lookup), par **scan du code-barres** à la douchette, ou via « Sélectionner des articles », quantités, **prix unitaire saisi par le vendeur** (champ vide au départ, obligatoire et supérieur à 0), **sans réduction** (montant de ligne = quantité × prix unitaire), mode de paiement (espèces, carte, chèque, virement), contrôle du stock disponible.
- Dans la liste de recherche, dans « Sélectionner des articles » et sous la description de chaque ligne, le **fournisseur** et le **prix vendeur** servent de repère. Le prix vendeur est **masqué par défaut** (`•••••`, bouton œil pour l'afficher) pour que le client ne le voie pas ; rien de cela n'apparaît sur la facture imprimée.
- Le fournisseur d'un article ajouté sans fournisseur est renseigné automatiquement par son **premier achat**.
- **Pas de statut ni de vente en attente** : toute vente enregistrée est validée et le stock est déduit immédiatement.
- **Lignes simples** : Quantité · Prix unitaire · Montant de ligne = quantité × prix unitaire (pas de réduction sur les ventes).
- **Prix TTC (TVA incluse)** : comme le prix affiché en boutique ; seul le **Montant total** (= somme des montants de ligne) est affiché. La TVA est calculée en interne pour les statistiques.
- **Facture** `FAC-2026-00001` imprimable : lignes, **montant total**, **« Arrêtée la présente facture à la somme de … »**.
- Suppression (admin), pour corriger une erreur : ses écritures « Sortie vente » sont retirées et les articles **reviennent en stock**.
- **Scan à la douchette** : le pistolet tape le code-barres (ou le SKU) puis « Entrée » ; l'article correspondant exactement est ajouté, le curseur passe à la ligne vide suivante, et un article scanné une 2e fois voit sa **quantité augmentée** au lieu d'une nouvelle ligne.
- Historique des ventes : vues par période (aujourd'hui, 7 j, 30 j), recherche par n° de facture, remarque ou article des lignes (**SKU, code-barres, nom, catégorie**), FactBox avec lignes et totaux.
- Chaque ligne de vente garde une **copie du prix vendeur** de l'article au moment de la vente : c'est la base du salaire du vendeur (voir **Charges et salaires**).

### 💰 Charges et salaires (administrateur)
- Page **Charges**, dans la barre de navigation à côté de **Stock** : un **mois** à la fois (flèches mois précédent / suivant, sélecteur de mois).
- **Salaire des employés** calculé automatiquement à partir de leurs ventes : `Salaire = (prix de vente − prix vendeur) × commission %`, ligne par ligne ; un article vendu au prix vendeur ou en dessous ne rapporte rien (jamais de salaire négatif).
- Le **pourcentage de commission** de chaque employé est fixé par l'administrateur directement dans la grille (colonne « Commission (%) », de 0 à 100 %). Le prix vendeur reste masqué au client pendant la vente : l'écart négocié fait le salaire du vendeur.
- Grille des salaires : employé, commission, nombre de ventes, articles, montant vendu, total des prix vendeur, écart, salaire, total.
- **Électricité, internet, eau** (et **Autre**, avec libellé obligatoire) saisis par l'administrateur : type, date, montant, libellé ; ajout, modification (double-clic), suppression.
- Indicateurs du mois : ventes, achats, salaires, charges et **résultat du mois = ventes − achats − salaires − charges**. Le gain net du tableau de bord reste « ventes − achats ».

### 📈 Tableau de bord
- Présentation sobre façon « Role Center » : titre **Tableau de bord**, salutation et date.
- **8 tuiles** plates (cliquables) : **ventes du mois** (tendance vs mois précédent), **achats du mois** (factures, pièces entrées), **gain net du mois** (ventes − achats, vert ou rouge), **ventes du jour**, **charges du mois** (salaires + charges), **casses du mois** (pièces cassées et déclarations), **valeur du stock**, **articles en rupture**.
- **Gain net = ventes − achats** : ventes = montant TTC encaissé, achats = montant payé aux fournisseurs.
- Graphique **Chart.js** des 30 derniers jours : **ventes** (sarcelle) et **achats** (gris) jour par jour, avec les totaux de la période.
- Carte **Bilan** : ventes, achats, gain net et marge pour **ce mois**, **cette année** ou **depuis le début** ; pour le mois en cours, aussi **salaires et charges** et **résultat du mois** (ventes − achats − salaires − charges).
- 6 listes courtes : dernières ventes, derniers achats, meilleures ventes (30 jours), articles en rupture (lien « Acheter »), **charges du mois** et **dernières casses** du mois.

### ⚙️ Administration : gestion de l'application
- Écran **Administration → Paramètres de l'application** (administrateur) : **logo**, **nom**, **description** de la boutique et coordonnées imprimées sur les factures : **matricule fiscal**, **email** et **téléphone**.
- Le logo importé (PNG, JPEG ou GIF, 5 Mo max.) est redimensionné automatiquement et stocké en base ; bouton « Logo par défaut » pour revenir au logo par défaut.
- Le nom et le logo sont utilisés partout : barre d'application, barre de navigation, page de connexion, titre et icône de l'onglet.
- L'**en-tête des factures de vente et d'achat imprimées (PDF)** reprend le logo, le nom, la description, le matricule fiscal, le téléphone et l'email ; un aperçu s'affiche à côté du formulaire. Un champ laissé vide n'est pas imprimé.

### 📊 Reporting (Power BI) et entrepôt de données
- Menu **Reporting** (administrateur), à côté de Stock : **Dashboard Achat** et **Dashboard Vente**.
- Les deux pages sont vides pour l'instant : le cadre de la page accueillera les tableaux de bord **Power BI** (`darcraft-frontend/src/app/features/reporting/`).
- Dossier **`BI/`** : scripts **SQL Server 2016+** (structure uniquement) de la chaîne décisionnelle, à exécuter dans cet ordre :
  1. `StagingArea_DraftCraft.sql` → base `StagingArea_DraftCraft` : copie brute des tables utiles de `darcraft_erp` (`STG_Produits`, `STG_Ventes`, `STG_Lignes_Vente`…), sans clé ni contrainte, avec la date de chargement ;
  2. `DWH_DraftCraft.sql` → base `DWH_DraftCraft`, schéma `dwh` : **schéma en étoile** avec 2 tables de faits (`Fact_Achat`, `Fact_Vente`, grain = une ligne de facture) et 5 dimensions (`Dim_Date`, `Dim_Produit`, `Dim_Fournisseur`, `Dim_Utilisateur`, `Dim_ModePaiement`), pour suivre le gain net par jour, mois, année, article ou catégorie dans Power BI.
- L'ETL (ex. SSIS) qui alimente ces bases n'est pas fourni. ⚠️ Les deux scripts recréent leurs tables : leur contenu est supprimé.

### 🌍 Langues : français / anglais
- Toute l'application existe en **français** et en **anglais** : menus, pages, formulaires, messages, factures imprimées, montant en toutes lettres, titres des onglets.
- Sélecteur **FR / EN** : page de connexion, menu Paramètres (roue dentée), menu du profil (avatar) et page « Mon profil ». Le choix est mémorisé dans le navigateur.
- Les **dates, nombres et montants** suivent la langue : `1 234,500 DT` en français, `1,234.500 DT` en anglais.
- Les **messages du backend** (erreurs, contrôles de saisie) sont traduits selon l'en-tête `Accept-Language` envoyé par l'application.
- Les **données saisies** (noms des articles, fournisseurs, remarques…) restent telles qu'elles ont été saisies.
- Fonctionnement : le texte français sert de clé ; le dictionnaire anglais est dans `darcraft-frontend/src/app/core/i18n/en.ts` (côté serveur : `common/i18n/Messages.java`). Un texte sans traduction reste en français et est signalé dans la console en développement.

---

## 👥 Rôles et permissions

L'**employé** ne voit que les **ventes**, les **factures d'achat** (consultation, sans saisie de nouvel achat), les **fournisseurs**, les **articles**, les **catégories**, l'**état du stock** et la page **À commander** (en lecture seule, sans coûts). Il arrive directement sur les factures d'achat ; le tableau de bord, les écritures de stock et l'administration lui sont masqués.

| Fonctionnalité | ADMIN | EMPLOYE |
|---|:---:|:---:|
| Tableau de bord | ✅ | ❌ |
| Ventes : consulter, enregistrer (validation immédiate), imprimer | ✅ | ✅ |
| Ventes : supprimer (articles remis en stock) | ✅ | ❌ |
| Achats : consulter, imprimer | ✅ | ✅ |
| Achats : enregistrer un nouvel achat (entrée en stock immédiate) | ✅ | ❌ |
| Achats : supprimer (sortie du stock) | ✅ | ❌ |
| Fournisseurs, articles, catégories et sous-catégories : consulter | ✅ | ✅ |
| Fournisseurs, articles, catégories et sous-catégories : créer / modifier / supprimer | ✅ | ❌ |
| Stock : état du stock et alertes | ✅ | ✅ |
| Stock : page À commander (articles et quantités suggérées) | ✅ | ✅ |
| Stock : À commander, modifier les quantités, coût estimé, imprimer le bon de commande | ✅ | ❌ |
| Stock : écritures de stock (journal) | ✅ | ❌ |
| Stock : déclarer une casse (article cassé en magasin), l'annuler | ✅ | ❌ |
| Charges : salaires des employés (commission %), électricité, internet, eau, résultat du mois | ✅ | ❌ |
| Reporting : Dashboard Achat, Dashboard Vente | ✅ | ❌ |
| Gestion des utilisateurs | ✅ | ❌ |
| Paramètres de l'application (logo, nom, description, MF, email, téléphone) | ✅ | ❌ |

Les droits sont appliqués **côté serveur** (`@PreAuthorize`, règles d'URL Spring Security : un employé reçoit `403` sur `/api/dashboard`, `/api/stock/mouvements`, `/api/stock/casses`, `/api/charges` et `POST /api/achats`) et reflétés **côté client** (menus, boutons, recherche, `adminGuard`, page d'accueil selon le rôle).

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
├── produit       → Produit, Categorie, SousCategorie, Sku (SKU calculé), Ean13 (codes-barres)
├── stock         → MouvementStock, TypeMouvement, StockService (point d'entrée unique du stock)
├── achat         → CommandeAchat, LigneCommandeAchat, AchatService (entrée en stock + CMUP)
├── vente         → Vente, LigneVente, VenteService (sortie de stock, prix TTC saisi)
├── charge        → Charge, TypeCharge, Commissions (salaire = écart × %), ChargeService (mois)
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
    CATEGORIE ||--o{ SOUS_CATEGORIE : "contient"
    SOUS_CATEGORIE |o--o{ PRODUIT : "précise"
    COMMANDE_ACHAT ||--|{ LIGNE_COMMANDE_ACHAT : "contient"
    PRODUIT ||--o{ LIGNE_COMMANDE_ACHAT : "commandé"
    VENTE ||--|{ LIGNE_VENTE : "contient"
    PRODUIT ||--o{ LIGNE_VENTE : "vendu"
    PRODUIT ||--o{ MOUVEMENT_STOCK : "trace"
    UTILISATEUR ||--o{ CHARGE : "saisit"

    UTILISATEUR {
        string username UK
        string email UK
        enum role
        boolean actif
        decimal tauxCommission
    }
    CHARGE {
        enum type "ELECTRICITE, INTERNET, EAU, AUTRE"
        string libelle
        decimal montant
        date dateCharge
    }
    LIGNE_VENTE {
        int quantite
        decimal prixUnitaire
        decimal prixVendeur "copie à la vente"
        decimal montantTTC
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
    SOUS_CATEGORIE {
        string nom "unique dans la catégorie"
    }
    PRODUIT {
        string reference UK
        string codeBarres UK
        decimal prixAchatHT
        decimal prixVenteHT
        decimal tauxTva
        int quantiteStock
        int seuilQuantite
    }
    COMMANDE_ACHAT {
        string numero UK
        date dateAchat
        decimal montantTotal
    }
    LIGNE_COMMANDE_ACHAT {
        int quantite
        decimal prixUnitaire
        decimal montantLigne
        decimal prixVente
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

Les tables sont **générées automatiquement** par Hibernate (`spring.jpa.hibernate.ddl-auto=update`) au premier démarrage. La base compte **13 tables**, toutes utilisées : `utilisateurs`, `fournisseurs`, `categories`, `sous_categories`, `produits`, `commandes_achat`, `lignes_commande_achat`, `ventes`, `lignes_vente`, `mouvements_stock`, `charges`, `parametres_application` et `sequences_documents` (compteurs de numérotation).

> `ddl-auto=update` ajoute les nouvelles tables et colonnes mais ne supprime jamais celles qui ne servent plus : pour repartir d'un schéma propre, suivez **Vider la base et régénérer les données de démonstration** (section Installation).

---

## ⚖️ Règles métier

| Règle | Détail |
|---|---|
| Monnaie | Dinar tunisien, **3 décimales (millimes)**, arrondi `HALF_UP` identique côté serveur et client |
| Ligne de vente | Prix TTC saisi : `Montant de ligne = PU × Qté` (pas de réduction) ; part HT = montant / (1 + taux TVA) |
| Ligne d'achat | `Montant de ligne = PU × Qté`, sans TVA ni réduction ; montant total = somme des lignes |
| Montant total | Somme des montants de ligne. Droit de timbre désactivé par défaut (`darcraft.vente.timbre-fiscal=0.000`, mettre `1.000` pour l'ajouter) |
| CMUP | À l'enregistrement de l'achat : `(stock × coût actuel + qté achetée × coût net) / (stock + qté achetée)`, coût net = montant de ligne / qté |
| Stock | Ne change **que** par une écriture : **Entrée achat (+)**, **Sortie vente (−)** ou **Sortie casse (−)** ; jamais négatif ; stock = somme des écritures |
| Casse | Quantité ≤ stock disponible, motif obligatoire ; sortie au CMUP (coût unitaire inchangé), perte estimée = quantité × CMUP |
| Seuil de quantité | Article signalé quand stock ≤ seuil (rupture comprise) ; quantité suggérée à commander = seuil − stock + 1 (au moins 1) |
| Numérotation | Séquences annuelles sans doublon (verrou `SELECT … FOR UPDATE`) : `FAC-2026-00001`, `ACH-2026-00001`, `CAS-2026-00001` (casse) ; codes `FRN-0001`, `PRD-00001` ; bon de commande `BC-AAAAMMJJ-` + code fournisseur |
| SKU | `NOM-DESIGN-FOURNISSEUR-N°` abrégés, recalculé à chaque affichage (pas stocké en base) : il suit les modifications de la fiche |
| Code-barres | EAN-13 unique, chiffre de contrôle vérifié ; code interne = `619` + identifiant sur 9 chiffres + contrôle (article n° 1 → `6190000000019`) |
| Historique | Un fournisseur / produit avec historique ne peut pas être supprimé → il est **désactivé** |
| Salaire du vendeur | Par ligne vendue : `max(0, prix unitaire − prix vendeur) × quantité × commission %` (prix vendeur copié sur la ligne au moment de la vente), arrondi au millime ; cumulé sur le mois |
| Résultat du mois | `Ventes − achats − salaires − charges` (page Charges) ; le gain net du tableau de bord reste `ventes − achats` |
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

Au **premier démarrage sur une base vide**, les tables sont créées puis remplies avec des **données de démonstration fictives** (`darcraft.demo-data=true`) qui couvrent toutes les fonctions de l'application :

| Données | Contenu |
|---|---|
| Utilisateurs | 3 comptes (voir **Comptes de démonstration** ci-dessous) ; commission 10 % pour `employe`, 8 % pour `yassine` |
| Catégories | 8 catégories et **20 sous-catégories** (Poterie & Céramique › Plats & assiettes, Tapis & Mergoum › Tapis noués…) |
| Fournisseurs | 9 ateliers tunisiens (Nabeul, Sejnane, Kairouan, Médina de Tunis, Djerba, Sfax…) avec matricule fiscal |
| Articles | 25 articles `PRD-00001` … `PRD-00025` : sous-catégorie, couleur, design, fournisseur, **seuil de quantité** et code-barres EAN-13 `619…` |
| Achats | Un achat de **stock d'ouverture** par fournisseur (il y a 50 jours) et 5 réassorts récents, dont certains fixent un nouveau **prix vendeur** |
| Ventes | Environ 65 ventes sur 45 jours (plus nombreuses le week-end), vendues au prix vendeur ou jusqu'à 20 % au-dessus (arrondi au dinar), 4 modes de paiement |
| Casses | 4 articles cassés en magasin (`CAS-2026-00001` …), avec leur motif |
| Charges | Internet, électricité et eau des 3 derniers mois (jusqu'à aujourd'hui) et une charge « Autre » (emballages) |
| Alertes | Quelques articles en rupture ou sous leur seuil : notifications et page **À commander** remplies |

Le jeu de données est reproductible (générateur aléatoire à graine fixe) et se trouve dans `config/DataInitializer.java`.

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

Ouvrez **http://localhost:4200** : la **page de connexion** s'affiche.

### 🔑 Comptes de démonstration

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `admin` | `admin123` |
| Employé | `employe` | `employe123` |
| Employé | `yassine` | `employe123` |

> ⚠️ Changez ces mots de passe (page **Mon profil**) avant toute utilisation réelle. Pour démarrer avec une base vide (seul le compte `admin` est créé), mettez `darcraft.demo-data=false` **avant** le premier lancement.

### ♻️ Vider la base et régénérer les données de démonstration

1. Sauvegardez la base dans `sauvegardes/` (dossier ignoré par git ; avec Docker, ajoutez `-proot`) :

```powershell
C:\xampp\mysql\bin\mysqldump.exe -uroot --result-file=sauvegardes\darcraft_erp-avant-vidage.sql darcraft_erp
```

2. Arrêtez le backend, puis supprimez la base :

```powershell
C:\xampp\mysql\bin\mysql.exe -uroot -e "DROP DATABASE darcraft_erp;"
```

3. Relancez le backend : Hibernate recrée uniquement les tables et colonnes des entités (aucune table ni colonne inutilisée), puis les données de démonstration sont générées.

> Les **paramètres de l'application** (nom, logo, coordonnées) et les **comptes utilisateurs** sont supprimés avec la base : ressaisissez-les dans **Administration**, ou recopiez les tables `parametres_application` et `utilisateurs` depuis la sauvegarde.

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
| PATCH | `/api/utilisateurs/{id}/commission` | Taux de commission `{ tauxCommission }` (0 à 100 %) | ADMIN |
| PUT | `/api/utilisateurs/{id}/mot-de-passe` | Réinitialiser le mot de passe | ADMIN |
| GET | `/api/fournisseurs?q=&actif=` | Rechercher | tous |
| POST/PUT/DELETE/PATCH | `/api/fournisseurs[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/categories` | Lister (avec sous-catégories et nombre de produits) | tous |
| POST/PUT/DELETE | `/api/categories[/{id}]` | Gérer | ADMIN |
| POST/PUT/DELETE | `/api/categories/sous-categories[/{id}]` | Gérer les sous-catégories | ADMIN |
| GET | `/api/produits?q=&categorieId=&actif=&enRupture=&page=&size=&tri=&sens=` | Recherche paginée (`q` : SKU, nom, catégorie / sous-catégorie) | tous |
| GET | `/api/produits/selection` | Produits actifs (lignes de vente et d'achat) | tous |
| POST/PUT/DELETE/PATCH | `/api/produits[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/stock/resume` | Valorisation et compteurs | tous |
| GET | `/api/stock/alertes` | Articles en rupture ou au seuil de quantité (ou en dessous), avec `dateAlerte` (dernière écriture de stock) | tous |
| GET | `/api/stock/mouvements?q=&produitId=&type=&du=&au=&page=` | Écritures de stock (`type` = `ENTREE_ACHAT`, `SORTIE_VENTE` ou `SORTIE_CASSE` ; `q` : SKU, code-barres, article, catégorie, n° de document) | ADMIN |
| POST | `/api/stock/casses` | Déclarer une casse `{ produitId, quantite, motif }` → écriture « Sortie casse » | ADMIN |
| DELETE | `/api/stock/casses/{mouvementId}` | Annuler une casse → l'article revient en stock | ADMIN |
| GET | `/api/achats?q=&fournisseurId=&du=&au=&page=` | Factures d'achat paginées (`q` : n°, fournisseur, ou SKU / code-barres / nom / catégorie d'un article des lignes) | tous |
| GET | `/api/achats/{id}` | Détail d'un achat | tous |
| POST | `/api/achats` | Enregistrer un achat → entrée en stock + CMUP (prix vendeur facultatif par ligne) | ADMIN |
| DELETE | `/api/achats/{id}?motif=` | Supprimer un achat → sortie du stock | ADMIN |
| GET | `/api/ventes?q=&du=&au=&page=` | Ventes paginées (`q` : n°, remarque, ou SKU / code-barres / nom / catégorie d'un article des lignes) | tous |
| GET | `/api/ventes/{id}` | Détail d'une vente | tous |
| POST | `/api/ventes` | Enregistrer une vente (validée, stock déduit) | tous |
| DELETE | `/api/ventes/{id}?motif=` | Supprimer → écritures retirées, articles remis en stock | ADMIN |
| GET | `/api/dashboard` | Indicateurs du tableau de bord (ventes, achats et totaux pour le gain net) | ADMIN |
| GET | `/api/parametres` | Coordonnées de la boutique pour les factures (nom, description, MF, email, téléphone) | tous |
| GET | `/api/application` · `/api/application/logo` | Nom, description et logo de l'application | public |
| GET | `/api/charges?mois=2026-12` | Salaires, charges et résultat du mois (mois en cours par défaut) | ADMIN |
| POST/PUT/DELETE | `/api/charges[/{id}]` | Gérer les charges `{ type, libelle, montant, dateCharge }` | ADMIN |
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
├── BI/                              # scripts SQL Server : Staging Area + Data Warehouse (Power BI)
├── sauvegardes/                     # sauvegardes SQL locales de la base (ignoré par git)
├── darcraft-backend/                # API Spring Boot
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/tn/darcraft/erp/   # modules métier (voir Architecture)
│       ├── main/resources/application.properties
│       └── test/java/…                  # tests unitaires (calculs, CMUP, SKU, EAN-13, casse, commissions)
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
                                     # produits (articles, catégories), stock (état, écritures, À commander),
                                     # charges (salaires, électricité, internet, eau),
                                     # reporting, administration, utilisateurs, profil
```

---

## 🧪 Tests et build

```powershell
cd darcraft-backend; .\mvnw.cmd test
```

Tests unitaires des calculs monétaires (HT, montant de ligne, TVA, TTC, arrondi au millime), du CMUP, du **SKU**, des **codes-barres EAN-13**, de la **casse** (sortie de stock, stock insuffisant, annulation), du **salaire des vendeurs** (écart × commission) et des messages FR / EN de l'API.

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
| « Nom d'utilisateur ou mot de passe incorrect » avec un compte de démonstration | Les comptes de démo ne sont créés qu'au **premier démarrage**, sur une base vide. Si la base existait déjà ou si le mot de passe a été changé, utilisez le mot de passe actuel, ou faites-le réinitialiser par un autre administrateur (Administration → Utilisateurs) |
| Erreur CORS dans le navigateur | Le frontend doit tourner sur `http://localhost:4200` ou ajouter l'origine dans `darcraft.security.cors-origins` |
| Session expirée | Le jeton JWT dure 8 h : se reconnecter |

---

## 🔭 Pistes d'amélioration

- Réception partielle des commandes et retours fournisseurs.
- Avoirs (notes de crédit) au lieu de la suppression de facture, export comptable.
- Paiements multiples / échéancier.
- Impression des étiquettes code-barres (les codes EAN-13 sont déjà attribués) et lecture à la douchette au comptoir.
- Créer la facture d'achat directement depuis la page **À commander**.
- Photos des articles, catalogue multi-boutiques.
- Export PDF / Excel des états (stock, ventes) et rapports mensuels.
- Tests d'intégration (Testcontainers) et pipeline CI.

---

<div align="center">

**DarCraft** — *L'artisanat tunisien authentique, géré avec un vrai ERP.* 🇹🇳

</div>
