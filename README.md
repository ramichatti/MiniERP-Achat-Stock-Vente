<div align="center">

# Mini-ERP Achats · Stock · Ventes

**Application Web de Gestion Commerciale pour les PME**

Achats · Stock · Ventes au comptoir · Charges et salaires · Power BI · Utilisateurs

Spring Boot 4 · Angular 21 · MySQL · JWT

</div>

---

## Sommaire

1. [Présentation](#présentation)
2. [Stack technique](#stack-technique)
3. [Installation et lancement](#installation-et-lancement)
4. [Fonctionnalités](#fonctionnalités)
5. [Rôles et permissions](#rôles-et-permissions)
6. [Règles métier](#règles-métier)
7. [Architecture](#architecture)
8. [Modèle de données](#modèle-de-données)
9. [API REST](#api-rest)
10. [Configuration](#configuration)
11. [Business Intelligence](#business-intelligence)
12. [Structure du projet](#structure-du-projet)
13. [Tests et build](#tests-et-build)
14. [Dépannage](#dépannage)
15. [Pistes d'amélioration](#pistes-damélioration)

---

## Présentation

Ce mini-ERP web gère l'activité d'une boutique d'artisanat tunisien (poterie, tapis, cuivre, bijoux, bois d'olivier…) sur tout le cycle **fournisseur → achat → stock → vente au comptoir** :

| Étape | Ce que fait l'application |
|---|---|
| **Achats** | La facture du fournisseur est saisie ; à la validation, les articles entrent **immédiatement** en stock et le **coût moyen unitaire pondéré (CMUP)** est recalculé. |
| **Stock** | Le stock ne bouge que par trois écritures tracées : **Entrée achat (+)**, **Sortie vente (−)** et **Sortie casse (−)**. Un article est **Disponible** ou en **Rupture** ; un **seuil** l'annonce avant la rupture. |
| **Ventes** | Vente au comptoir validée immédiatement : articles saisis par SKU, nom ou **scan du code-barres**, prix TTC saisi par le vendeur, facture A4 avec le **montant en toutes lettres**. |
| **Charges** | **Salaire des vendeurs** calculé sur leurs ventes (commission), charges d'électricité, d'internet et d'eau, **résultat du mois**. |
| **Pilotage** | Page d'accueil pour chaque rôle, tableau de bord, alertes de stock, page **À commander** avec bons de commande, pages de reporting Power BI. |

Le **nom** et le **logo** affichés sont des paramètres : par défaut **« Boutique Name »** et le logo de `darcraft-frontend/public/`, modifiables par l'administrateur (*menu du profil → Administration → Paramètres de l'application*). L'interface s'inspire de **Microsoft Dynamics 365 Business Central** et existe en **français** et en **anglais**.

---

## Stack technique

| Couche | Technologies |
|---|---|
| Backend | Java 17, **Spring Boot 4.1**, Spring Web MVC, Spring Data JPA (Hibernate 7), Spring Security + OAuth2 Resource Server (JWT HS256), Bean Validation, Lombok |
| Base de données | **MySQL 8** (Docker) ou **MariaDB** (XAMPP) |
| Frontend | **Angular 21** (composants standalone, signals, zoneless, control flow `@if` / `@for`), Reactive Forms, RxJS, **Chart.js**, Bootstrap Icons |
| BI | SQL Server 2016+ (Staging Area + Data Warehouse en étoile), Power BI |
| Outils | Maven Wrapper, Angular CLI, npm, Docker Compose |

---

## Installation et lancement

### Prérequis

| Outil | Version |
|---|---|
| JDK | **17** ou plus |
| Node.js | 20.19+ ou 22+ (testé avec 24) |
| MySQL | MySQL 8 (Docker) **ou** MariaDB de XAMPP |
| Git | Pour cloner le projet (facultatif : le projet peut aussi être téléchargé en ZIP) |

Maven et Angular CLI ne sont pas à installer : le backend inclut le **Maven Wrapper** (`mvnw.cmd`) et le frontend utilise la CLI de ses dépendances (`npm start`, `npx ng`).

### Récupérer le projet

Le code est sur GitHub : **https://github.com/ramichatti/MiniERP-Achat-Stock-Vente**

**Option A : cloner avec Git** (recommandé, permet de récupérer les mises à jour) :

```powershell
git clone https://github.com/ramichatti/MiniERP-Achat-Stock-Vente.git
```

```powershell
cd MiniERP-Achat-Stock-Vente
```

Pour récupérer les dernières modifications, dans le dossier du projet :

```powershell
git pull
```

**Option B : télécharger le ZIP** (sans Git) : sur la page GitHub, cliquez sur **Code → Download ZIP**, ou :

```powershell
Invoke-WebRequest https://github.com/ramichatti/MiniERP-Achat-Stock-Vente/archive/refs/heads/main.zip -OutFile MiniERP.zip
```

```powershell
Expand-Archive MiniERP.zip -DestinationPath .
```

Le projet se trouve alors dans le dossier `MiniERP-Achat-Stock-Vente-main`. Une copie ZIP ne se met pas à jour avec `git pull` : il faut la télécharger de nouveau.

> Si le dépôt est privé, seuls les comptes GitHub qui y ont accès peuvent le cloner ou le télécharger.

### 1. Démarrer la base de données (port 3306)

**Option A : XAMPP.** Démarrez **MySQL** depuis le panneau XAMPP (utilisateur `root`, mot de passe vide). Sans le panneau :

```powershell
Start-Process C:\xampp\mysql\bin\mysqld.exe -ArgumentList '--defaults-file=C:\xampp\mysql\bin\my.ini','--standalone' -WindowStyle Hidden
```

**Option B : Docker.** À la racine du projet :

```powershell
docker compose up -d
```

Le mot de passe `root` du conteneur est `root` : définissez `DB_PASSWORD` avant de lancer le backend (étape 2).

La base `darcraft_erp` est créée automatiquement au premier démarrage du backend.

### 2. Lancer le backend (Spring Boot, port 8080)

```powershell
cd darcraft-backend
```

```powershell
.\mvnw.cmd spring-boot:run
```

Avec Docker (mot de passe `root`) :

```powershell
$env:DB_PASSWORD = "root"; .\mvnw.cmd spring-boot:run
```

Sous Linux ou macOS : `./mvnw spring-boot:run`. Le backend est prêt quand le journal affiche `Tomcat started on port 8080`.

**Email « Mot de passe oublié ».** Le code de réinitialisation part du compte réglé dans **Paramètres de l'application → Email d'envoi** (adresse + *mot de passe d'application* Gmail, bouton « Envoyer un email de test »). Valeur par défaut, à ne jamais versionner : `darcraft-backend/config/application.properties` (dossier ignoré par git, lu automatiquement au démarrage) :

```properties
spring.mail.username=adresse@gmail.com
spring.mail.password=xxxx xxxx xxxx xxxx
```

Les variables `MAIL_USERNAME` / `MAIL_PASSWORD` fonctionnent aussi. Autre fournisseur que Gmail : `MAIL_HOST` et `MAIL_PORT` (par défaut `smtp.gmail.com` et `587`). Sans compte d'envoi, aucun email n'est envoyé : le code est écrit dans le journal du backend.

### 3. Lancer le frontend (Angular, port 4200)

Dans un second terminal :

```powershell
cd darcraft-frontend
```

```powershell
npm install
```

```powershell
npm start
```

Ouvrez **http://localhost:4200** : la page de connexion s'affiche. Après connexion, l'administrateur comme l'employé arrivent sur la page **Accueil**.

### Comptes de démonstration

| Rôle | Identifiant | Mot de passe | Commission |
|---|---|---|---|
| Administrateur | `admin` | `admin123` | — |
| Employé | `employe` | `employe123` | 10 % |
| Employé | `yassine` | `employe123` | 8 % |

> Ces comptes ne sont créés qu'au **premier démarrage sur une base vide**. Changez les mots de passe (page **Mon profil**) avant toute utilisation réelle.

### Données de démonstration

Avec `darcraft.demo-data=true` (valeur par défaut), le premier démarrage remplit la base de **données fictives** qui couvrent toutes les fonctions :

| Données | Contenu |
|---|---|
| Catégories | 8 catégories et 20 sous-catégories (Poterie & Céramique › Plats & assiettes, Tapis & Mergoum › Tapis noués…) |
| Fournisseurs | 9 ateliers tunisiens (Nabeul, Sejnane, Kairouan, Médina de Tunis, Djerba, Sfax…) avec matricule fiscal |
| Articles | 25 articles `PRD-00001` à `PRD-00025` : sous-catégorie, couleur, design, fournisseur, seuil de quantité, code-barres EAN-13 `619…` |
| Achats | Un stock d'ouverture par fournisseur (il y a 50 jours) et 5 réassorts récents, dont certains fixent un nouveau prix vendeur |
| Ventes | Environ 65 ventes sur 45 jours, au prix vendeur ou jusqu'à 20 % au-dessus, avec les 4 modes de paiement |
| Casses | 4 articles cassés en magasin (`CAS-2026-00001`…) avec leur motif |
| Charges | Internet, électricité et eau des 3 derniers mois, et une charge « Autre » (emballages) |
| Alertes | Quelques articles en rupture ou sous leur seuil, pour remplir les notifications et la page **À commander** |

Le jeu de données est reproductible (générateur aléatoire à graine fixe) : voir `config/DataInitializer.java`. Pour démarrer avec une base vide (seul le compte `admin` est créé), mettez `darcraft.demo-data=false` **avant** le premier lancement.

### Vider la base et régénérer les données

1. Sauvegardez la base dans `sauvegardes/` (dossier ignoré par git ; avec Docker, ajoutez `-proot`) :

```powershell
C:\xampp\mysql\bin\mysqldump.exe -uroot --result-file=sauvegardes\darcraft_erp-avant-vidage.sql darcraft_erp
```

2. Arrêtez le backend, puis supprimez la base :

```powershell
C:\xampp\mysql\bin\mysql.exe -uroot -e "DROP DATABASE darcraft_erp;"
```

3. Relancez le backend : Hibernate recrée les tables, puis les données de démonstration sont générées.

> Les **paramètres de l'application** (nom, logo, coordonnées, devise, couleur) et les **comptes** sont supprimés avec la base : ressaisissez-les, ou recopiez les tables `parametres_application` et `utilisateurs` depuis la sauvegarde.

---

## Fonctionnalités

### Interface

| Élément | Description |
|---|---|
| **Connexion** | Carte blanche centrée sur fond gris, logo, champs soulignés, choix de la langue en pied de page |
| **Barre unique** | Logo et nom · Accueil · Tableau de bord (administrateur) · Ventes · Achats · Stock (badge = articles à commander) · Charges · Power BI · recherche · notifications · profil. Menus en **pastilles** ; la page active est surlignée dans la couleur de l'application. Les sous-menus sont des cartes : chaque lien a une icône dans la couleur de l'application et une courte description. Sur écran moyen, le nom de l'application s'efface ; sur téléphone, les menus passent dans un panneau derrière ☰ (page assombrie) |
| **Recherche « Que voulez-vous faire ? »** (**Alt+Q** ou Ctrl+K) | Pages et tâches, **articles** (SKU, code-barres, nom, catégorie, avec le stock) et **factures** de vente et d'achat cherchées sur le serveur ; accents ignorés, navigation ↑ ↓ Entrée Échap |
| **Notifications** | Articles en **rupture** (rouge) ou **sous le seuil** (jaune), avec la date de la dernière écriture de stock |
| **Menu du profil** | En-tête aux couleurs de l'application : avatar, nom, e-mail, rôle, dernière connexion · Mon profil (le mot de passe se change sur cette page) · groupe **Administration** pour l'administrateur seulement (Utilisateurs, Paramètres de l'application) · langue FR / EN · Se déconnecter |
| **Pages de liste** | Barre de commandes (Nouveau, Modifier, Supprimer…), recherche, **vues** (Aujourd'hui, 7 jours, En rupture…), filtres, grille avec ligne sélectionnée |
| **FactBox** | Volet de droite qui détaille l'article, le fournisseur ou le document sélectionné |
| **Fiches et documents** | Sections repliables (**FastTabs** : Général, Lignes, Paiement…), totaux en bas des lignes |
| **Lignes de document** | Saisie par **SKU**, nom ou **scan du code-barres**, liste de recherche, action **« Sélectionner des articles »** (choix multiple avec quantités) |
| **Dialogues** | Boutons OK / Annuler, confirmations Oui / Non |

Police Segoe UI, couleur d'accent bleue (#0f6cbd) et menus en barre latérale par défaut ; chaque utilisateur choisit **barre latérale ou barre en haut** dans son menu du profil (sous Langue et Mode), interface responsive (ordinateur, tablette, téléphone).

### Authentification et utilisateurs

- Connexion par **jeton JWT** (HMAC-SHA256, valable 8 h) ; mots de passe chiffrés avec **BCrypt**.
- Deux rôles : **`ADMIN`** et **`EMPLOYE`**.
- Gestion des comptes (administrateur) : création, modification, activation / désactivation, réinitialisation du mot de passe, suppression, **taux de commission**.
- **Connexion par nom d'utilisateur ou e-mail** (majuscules ignorées).
- **Mot de passe oublié** (page de connexion), en 3 étapes : nom d'utilisateur ou e-mail → **code à 6 chiffres** reçu par email (valable 15 minutes) → nouveau mot de passe. La réponse est la même que l'email existe ou non ; seule l'empreinte SHA-256 du code est stockée ; au 5e code faux, le code est annulé.
- **Alertes par email à l'administrateur** (Paramètres de l'application → Alertes par email) : un email professionnel à chaque **casse déclarée** (article, quantité, motif, perte estimée au CMUP, déclarant) et quand un article **atteint son seuil ou tombe en rupture** (liste « À commander » complète, groupée par fournisseur, avec quantités suggérées et coût estimé). Destinataires au choix (vide = adresse d'envoi), chaque type activable, bouton « Envoyer la liste « À commander » maintenant ». Envoi en arrière-plan, seulement après l'enregistrement réussi ; une erreur d'envoi ne bloque jamais la vente ni la casse. Liens des emails : `darcraft.frontend-url` (variable `FRONTEND_URL`, par défaut `http://localhost:4200`).
- **Paramètres de l'application** : compte **Email d'envoi** (adresse, mot de passe d'application jamais réaffiché, email de test) et **Commission des employés** : commission (%) et montant du mois de chaque employé, avec un interrupteur pour afficher ou masquer ces chiffres dans sa barre du haut.
- Garde-fous : on ne peut ni se désactiver soi-même, ni supprimer le dernier administrateur actif.
- Page **Mon profil** : carte d'identité (avatar, nom, rôle, état actif, identifiant ; dernière connexion, date de création, société, commission de l'employé), carte **Informations personnelles**, carte **Mot de passe** (œil sur chaque champ, indicateur de force, règles cochées pendant la saisie, confirmation vérifiée), carte **Préférences** (langue FR / EN et devise de l'application) et carte **Vos accès** selon le rôle.

### Fournisseurs

- Fiche : code automatique (`FRN-0001`), raison sociale, **matricule fiscal** tunisien (`1234567/A/M/000`), contact, adresse, **gouvernorat** (les 24), spécialité.
- Recherche, filtre actif / inactif, date d'ajout ; un fournisseur qui a un historique est **désactivé** au lieu d'être supprimé.

### Articles et catégories

- **Fiche article** (même écran en création et en modification) : n° automatique (`PRD-00001`), nom, catégorie et sous-catégorie, fournisseur, description, couleur, design, code-barres et **seuil de quantité**. En modification s'affichent aussi le SKU, la date d'ajout, le coût unitaire (CMUP) et le stock, en lecture seule.
- **SKU** calculé à partir de la fiche, jamais stocké : `NOM-DESIGN-FOURNISSEUR-N°`, chaque partie abrégée (un mot → 3 premières lettres, plusieurs mots → initiales). Exemple : *Plat décoratif Nabeul* / *Floral* / *Atelier Céramique Nabeul* / `PRD-00001` → `PDN-FLO-ACN-00001`. L'article est identifié par son SKU dans toutes les tables et sur les factures.
- **Code-barres EAN-13** : saisi (13 chiffres, clé de contrôle vérifiée, unique) ou attribué automatiquement : `619` (préfixe GS1 de la Tunisie) + identifiant sur 9 chiffres + clé.
- **Seuil de quantité** : quand le stock descend au seuil, l'article est signalé **avant la rupture** (badge, notifications, page À commander).
- Un nouvel article commence à **0** : son stock arrive par un achat. Coût et stock ne changent jamais en modifiant la fiche.
- Recherche paginée côté serveur par **SKU, nom, catégorie ou sous-catégorie**, tri et filtres.
- **Catégories et sous-catégories** : liste hiérarchique avec le nombre d'articles. Une sous-catégorie qui a des articles ne peut être ni supprimée ni déplacée ; supprimer une catégorie vide supprime aussi ses sous-catégories.

### Achats

- Pas de statut : un achat validé est **réceptionné** aussitôt (entrée en stock + recalcul du CMUP).
- Facture d'achat `ACH-2026-00001` multi-lignes : quantité, prix unitaire, montant de ligne (`PU × Qté`) et **prix vendeur** facultatif ; un seul **montant total**, sans TVA ni réduction.
- Une fois le fournisseur choisi, seuls **ses articles** sont proposés.
- Le **prix vendeur** saisi devient le prix de vente de l'article, affiché comme repère pendant la vente.
- Liste : vues Tous / Aujourd'hui / 7 jours / 30 jours / Ce mois-ci, filtres fournisseur et dates, recherche par n°, fournisseur ou article des lignes (SKU, code-barres, nom, catégorie).
- Facture imprimable : en-tête de la boutique, fournisseur, montant en lettres, zones de signature.
- Suppression (administrateur) pour corriger une erreur : les articles **sortent du stock** ; refusée si ces articles ont déjà été vendus.

### Stock

- **État du stock** : valeur au coût (CMUP) et au prix de vente, nombre d'articles, alertes, ruptures, colonne Seuil.
- **Écritures de stock** (journal) : date, type, document d'origine (lien), article, quantité ±, stock avant → après, motif, utilisateur ; vues par type, filtres par période et article, recherche par SKU, code-barres, article, catégorie ou n° de document.
- **Trois types d'écriture seulement** : Entrée achat (+), Sortie vente (−), Sortie casse (−). Le stock d'un article est toujours la somme de ses écritures.
- **Déclarer une casse** (administrateur et employé) : article, quantité (au plus le stock), **motif obligatoire** ; la perte estimée (quantité × CMUP) s'affiche avant validation. N° `CAS-2026-00001`. Une casse peut être **annulée** par l'administrateur : l'article revient en stock.
- **À commander** : articles en rupture ou au seuil, **regroupés par fournisseur** ; **quantité suggérée** = seuil − stock + 1, modifiable ; coût estimé au CMUP ; **bon de commande** par fournisseur (`BC-AAAAMMJJ-FRN-0001`) à imprimer ou enregistrer en PDF.
- Verrou optimiste (`@Version`) sur les articles contre les accès simultanés.

### Ventes

- **Vente au comptoir** : lignes saisies par SKU ou nom, par **scan à la douchette** ou via « Sélectionner des articles » ; quantité, **prix unitaire saisi par le vendeur** (obligatoire, > 0), mode de paiement (espèces, carte, chèque, virement), contrôle du stock disponible.
- **Scan** : le lecteur tape le code-barres puis Entrée ; l'article est ajouté et le curseur passe à la ligne suivante. Un article scanné une deuxième fois voit sa **quantité augmenter**.
- Le **fournisseur** et le **prix vendeur** s'affichent comme repères sous chaque ligne. Le prix vendeur est une pastille **masquée par défaut** (« Prix vendeur ••••• », bouton œil) pour que le client ne le voie pas ; une fois affiché, un bouton → le recopie dans le prix unitaire. Il n'apparaît jamais sur la facture.
- Pas de statut ni de vente en attente : une vente enregistrée est validée et le stock est déduit immédiatement.
- Prix **TTC** (TVA incluse) ; montant de ligne = quantité × prix unitaire, sans réduction ; **montant total** = somme des lignes. La TVA est calculée en interne pour les statistiques.
- **Facture** `FAC-2026-00001` imprimable avec « Arrêtée la présente facture à la somme de … ».
- Historique : vues par période, recherche par n°, remarque ou article des lignes, FactBox avec lignes et totaux.
- Chaque ligne garde une **copie du prix vendeur** au moment de la vente : c'est la base du salaire du vendeur.
- Suppression (administrateur) pour corriger une erreur : les articles **reviennent en stock**.

### Charges et salaires

- Page **Charges** (administrateur), un **mois** à la fois.
- **Salaire des employés** calculé sur leurs ventes, ligne par ligne : `(prix de vente − prix vendeur) × quantité × commission %`, jamais négatif. Le taux de commission (0 à 100 %) se règle directement dans la grille.
- Grille des salaires : employé, commission, nombre de ventes, articles, montant vendu, total des prix vendeur, écart, salaire.
- **Charges** saisies par l'administrateur : électricité, internet, eau, et « Autre » (libellé obligatoire).
- **Résultat du mois** = ventes − achats − salaires − charges.

### Accueil (administrateur et employé)

- Première page après la connexion, juste avant **Tableau de bord** dans la barre de navigation (`/accueil`).
- **Bandeau de bienvenue** : nom de l'application, salutation selon l'heure (Bonjour, Bon après-midi, Bonsoir) avec le prénom, et logo.
- **8 actions rapides** en cartes, avec une icône dans la couleur de l'application, selon le rôle :
  - administrateur : nouvelle vente, factures de vente, nouvel achat, factures d'achat, articles, état du stock, à commander, charges ;
  - employé : nouvelle vente, factures de vente, factures d'achat, fournisseurs, catégories, articles, état du stock, à commander.
- Page simple, sans chiffres : les indicateurs restent dans le **Tableau de bord** (administrateur). Sur téléphone, les cartes passent en liste compacte.

### Tableau de bord (administrateur)

- Même style que l'Accueil : **bandeau de bienvenue** (nom de l'application, salutation, logo) puis trois sections titrées, en cartes arrondies avec une icône dans la couleur de l'application (les alertes restent en rouge).
- **Activités** : 8 cartes cliquables avec icône : ventes du mois (tendance vs mois précédent), achats du mois, **gain net** du mois (ventes − achats, vert ou rouge), ventes du jour, charges du mois, casses du mois, valeur du stock, articles en rupture (rouge s'il y en a).
- **Analyse** : graphique **Chart.js** des 30 derniers jours (ventes et achats jour par jour) et carte **Bilan** pour ce mois, cette année ou depuis le début : ventes, achats, gain net, marge ; pour le mois en cours, salaires et charges et **résultat du mois**.
- **Activité récente** : 6 listes courtes : dernières ventes, derniers achats, meilleures ventes (30 jours, classées), articles en rupture (lien « Acheter »), charges du mois, dernières casses.

### Paramètres de l'application (administrateur)

- Page en cartes, accessible par le menu du profil → Administration :
  - **Identité de la boutique** : **logo** (clic ou **glisser-déposer** sur la zone du logo), **nom** et **description**, avec compteurs de caractères ;
  - **Couleur de l'application** : 9 couleurs proposées (**bleu #0f6cbd par défaut**, sarcelle, bleu nuit, indigo, violet, vert, terre cuite, bordeaux, graphite) ou une couleur **personnalisée** (sélecteur du navigateur). Toute la palette en est déduite (survol, fonds clairs, dégradé des bandeaux) : boutons, liens, menus, bandeau de l'Accueil, graphiques et page de connexion. Elle s'applique tout de suite, sans rechargement, pour tous les utilisateurs. Une couleur trop claire pour un texte blanc lisible (contraste < 4,5) est refusée ;
  - **Coordonnées (factures)** : **matricule fiscal**, **téléphone** et **e-mail** ;
  - **Devise** d'affichage des montants, en cartes à choix unique : **dinar tunisien (TND) par défaut**, ou euro, dollar américain, livre sterling, dirham marocain, dinar algérien. Elle fixe le symbole (DT, €, $…) et les décimales (3 pour le dinar, 2 pour les autres) de tous les montants ; les montants enregistrés ne sont pas convertis. Après un changement, l'application se recharge.
- **Aperçu en direct** (colonne de droite), dans la couleur choisie : bandeau de l'accueil, boutons et liens, onglet du navigateur, barre de navigation et en-tête de facture avec un total dans la devise choisie.
- Barre flottante **« Modifications non enregistrées »** avec Annuler / Enregistrer dès qu'un champ change.
- Logo importé en PNG, JPEG ou GIF (5 Mo maximum), redimensionné et stocké en base ; lien « Logo par défaut » pour revenir au logo d'origine.
- Nom et logo apparaissent dans la barre, sur la page de connexion, dans le titre et l'icône de l'onglet, et en **en-tête des factures** imprimées (avec la description et les coordonnées ; un champ vide n'est pas imprimé).

### Langues : français / anglais

- Toute l'interface existe en **français** et en **anglais** : menus, pages, messages, factures, montant en toutes lettres, titres des onglets.
- Choix de la langue sur la page de connexion, dans le menu du profil et sur la page Mon profil ; il est mémorisé dans le navigateur.
- Dates, nombres et montants suivent la langue : `1 234,500 DT` en français, `1,234.500 DT` en anglais (symbole et décimales selon la devise choisie).
- Les messages d'erreur du backend sont traduits selon l'en-tête `Accept-Language`.
- Fonctionnement : le texte français sert de clé ; le dictionnaire anglais est dans `darcraft-frontend/src/app/core/i18n/en.ts` (backend : `common/i18n/Messages.java`).

---

## Rôles et permissions

| Fonctionnalité | ADMIN | EMPLOYE |
|---|:---:|:---:|
| Accueil : actions rapides selon le rôle | ✅ | ✅ |
| Tableau de bord | ✅ | ❌ |
| Ventes : consulter, enregistrer, imprimer | ✅ | ✅ |
| Ventes : supprimer | ✅ | ❌ |
| Achats : consulter, imprimer | ✅ | ✅ |
| Achats : enregistrer, supprimer | ✅ | ❌ |
| Fournisseurs, articles, catégories : consulter | ✅ | ✅ |
| Fournisseurs, articles, catégories : créer, modifier, supprimer | ✅ | ❌ |
| Stock : état du stock, alertes, page À commander (lecture seule, sans coûts) | ✅ | ✅ |
| Stock : quantités à commander, coût estimé, bon de commande | ✅ | ❌ |
| Stock : déclarer une casse | ✅ | ✅ |
| Stock : écritures de stock, annuler une casse | ✅ | ❌ |
| Charges et salaires | ✅ | ❌ |
| Power BI | ✅ | ❌ |
| Utilisateurs, paramètres de l'application | ✅ | ❌ |

Les droits sont vérifiés **côté serveur** (`@PreAuthorize` et règles d'URL de Spring Security : un employé reçoit `403`) et reflétés **côté client** (menus, boutons, recherche, `adminGuard`, actions rapides de la page d'accueil).

---

## Règles métier

| Règle | Détail |
|---|---|
| Monnaie | Dinar tunisien, **3 décimales** (millimes), arrondi `HALF_UP` identique côté serveur et client |
| Ligne de vente | Prix TTC saisi : `montant = PU × Qté` ; part HT = montant / (1 + taux de TVA) |
| Ligne d'achat | `montant = PU × Qté`, sans TVA ni réduction ; total = somme des lignes |
| Droit de timbre | Désactivé par défaut (`darcraft.vente.timbre-fiscal=0.000`) ; `1.000` pour l'ajouter à chaque vente |
| CMUP | À chaque achat : `(stock × coût actuel + qté achetée × coût net) / (stock + qté achetée)` |
| Stock | Change **uniquement** par une écriture (Entrée achat, Sortie vente, Sortie casse) ; jamais négatif |
| Casse | Quantité ≤ stock, motif obligatoire ; sortie au CMUP, perte estimée = quantité × CMUP |
| Seuil | Article signalé quand stock ≤ seuil ; quantité suggérée = seuil − stock + 1 (au moins 1) |
| Numérotation | Séquences annuelles sans doublon (verrou `SELECT … FOR UPDATE`) : `FAC-2026-00001`, `ACH-2026-00001`, `CAS-2026-00001` ; codes `FRN-0001`, `PRD-00001` |
| SKU | Calculé à chaque affichage à partir de la fiche (non stocké) |
| Code-barres | EAN-13 unique ; code interne = `619` + identifiant sur 9 chiffres + clé (article n° 1 → `6190000000019`) |
| Historique | Un fournisseur ou un article qui a un historique est désactivé, pas supprimé |
| Salaire du vendeur | Par ligne : `max(0, prix unitaire − prix vendeur) × quantité × commission %`, cumulé sur le mois |
| Gain net / résultat | Gain net = ventes − achats ; résultat du mois = ventes − achats − salaires − charges |
| Factures | Désignation et référence de l'article sont **copiées** sur la ligne : la facture reste fidèle si l'article change |

---

## Architecture

```mermaid
flowchart LR
    U[Navigateur] -->|HTTP :4200| A[Angular 21<br/>SPA]
    A -->|REST JSON + Bearer JWT<br/>:8080/api| C[Controllers<br/>Spring MVC]
    C --> S[Services<br/>règles métier, transactions]
    S --> R[Repositories<br/>Spring Data JPA]
    R --> DB[(MySQL<br/>darcraft_erp)]
    SEC[Spring Security<br/>JWT HS256 + rôles] -.filtre.-> C
```

Le backend est organisé **par module métier** ; chaque module suit le schéma **Entity → Repository → Service → Controller**, avec des **DTO** (`record` Java) :

```
tn.darcraft.erp
├── common        BaseEntity, calculs monétaires (Montants), pagination, numérotation, erreurs, i18n
├── config        SecurityConfig (JWT, CORS), DataInitializer (démo), paramètres de la boutique
├── security      AuthController / AuthService (connexion), TokenService, utilisateur courant
├── utilisateur   Utilisateur, Role (ADMIN, EMPLOYE)
├── fournisseur   Fournisseur
├── produit       Produit, Categorie, SousCategorie, Sku, Ean13, RechercheSku
├── stock         MouvementStock, TypeMouvement, StockService (seul point d'entrée du stock)
├── achat         CommandeAchat, LigneCommandeAchat, AchatService (entrée en stock + CMUP)
├── vente         Vente, LigneVente, ModePaiement, VenteService (sortie de stock)
├── charge        Charge, TypeCharge, Commissions (salaires), ChargeService
├── application   ParametreApplication (nom, logo, coordonnées, devise, couleur)
└── dashboard     indicateurs et statistiques
```

Le frontend est découpé en `core` (modèles, services HTTP, intercepteur JWT, guards, i18n), `shared` (composants réutilisables), `layout` (barre, recherche) et `features` (une page par module, chargée à la demande).

---

## Modèle de données

```mermaid
erDiagram
    UTILISATEUR ||--o{ VENTE : "vend"
    UTILISATEUR ||--o{ COMMANDE_ACHAT : "saisit"
    UTILISATEUR ||--o{ MOUVEMENT_STOCK : "effectue"
    UTILISATEUR ||--o{ CHARGE : "saisit"
    FOURNISSEUR ||--o{ COMMANDE_ACHAT : "reçoit"
    FOURNISSEUR ||--o{ PRODUIT : "fournit"
    CATEGORIE ||--o{ SOUS_CATEGORIE : "contient"
    CATEGORIE ||--o{ PRODUIT : "classe"
    SOUS_CATEGORIE |o--o{ PRODUIT : "précise"
    COMMANDE_ACHAT ||--|{ LIGNE_COMMANDE_ACHAT : "contient"
    PRODUIT ||--o{ LIGNE_COMMANDE_ACHAT : "acheté"
    VENTE ||--|{ LIGNE_VENTE : "contient"
    PRODUIT ||--o{ LIGNE_VENTE : "vendu"
    PRODUIT ||--o{ MOUVEMENT_STOCK : "trace"

    UTILISATEUR {
        string username UK
        string email UK
        enum role
        boolean actif
        decimal tauxCommission
    }
    FOURNISSEUR {
        string code UK
        string raisonSociale
        string matriculeFiscal
        string gouvernorat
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
    LIGNE_VENTE {
        int quantite
        decimal prixUnitaire
        decimal prixVendeur "copie à la vente"
        decimal montantTTC
    }
    MOUVEMENT_STOCK {
        enum type "ENTREE_ACHAT, SORTIE_VENTE, SORTIE_CASSE"
        int quantite
        int stockAvant
        int stockApres
        string referenceDocument
    }
    CHARGE {
        enum type "ELECTRICITE, INTERNET, EAU, AUTRE"
        string libelle
        decimal montant
        date dateCharge
    }
```

Les **13 tables** sont créées par Hibernate (`spring.jpa.hibernate.ddl-auto=update`) : `utilisateurs`, `fournisseurs`, `categories`, `sous_categories`, `produits`, `commandes_achat`, `lignes_commande_achat`, `ventes`, `lignes_vente`, `mouvements_stock`, `charges`, `parametres_application` et `sequences_documents` (compteurs de numérotation).

> `ddl-auto=update` ajoute les nouvelles tables et colonnes mais ne supprime jamais les anciennes : pour repartir d'un schéma propre, voir [Vider la base et régénérer les données](#vider-la-base-et-régénérer-les-données).

---

## API REST

Toutes les routes, sauf la connexion et la lecture du nom / logo de l'application, exigent l'en-tête `Authorization: Bearer <jeton>`. Les erreurs ont le format `{ status, error, message, path, errors }`, en français par défaut, en anglais avec `Accept-Language: en`.

| Méthode | URL | Description | Rôle |
|---|---|---|---|
| POST | `/api/auth/login` | Connexion → jeton JWT + profil | public |
| GET | `/api/auth/me` | Profil de l'utilisateur connecté | tous |
| PUT | `/api/auth/mot-de-passe` | Changer son mot de passe | tous |
| GET / POST | `/api/utilisateurs` | Lister / créer | ADMIN |
| GET / PUT / DELETE | `/api/utilisateurs/{id}` | Détail / modifier / supprimer | ADMIN |
| PATCH | `/api/utilisateurs/{id}/actif` | Activer / désactiver | ADMIN |
| PATCH | `/api/utilisateurs/{id}/commission` | Taux de commission (0 à 100 %) | ADMIN |
| PUT | `/api/utilisateurs/{id}/mot-de-passe` | Réinitialiser le mot de passe | ADMIN |
| GET | `/api/fournisseurs?q=&actif=` · `/api/fournisseurs/{id}` | Rechercher / détail | tous |
| POST / PUT / DELETE / PATCH | `/api/fournisseurs[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/categories` | Catégories avec sous-catégories et nombre d'articles | tous |
| POST / PUT / DELETE | `/api/categories[/{id}]` · `/api/categories/sous-categories[/{id}]` | Gérer | ADMIN |
| GET | `/api/produits?q=&categorieId=&actif=&enRupture=&page=&size=&tri=&sens=` | Recherche paginée (SKU, nom, catégorie) | tous |
| GET | `/api/produits/selection` · `/api/produits/{id}` | Articles actifs pour les lignes / détail | tous |
| POST / PUT / DELETE / PATCH | `/api/produits[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/stock/resume` | Valorisation et compteurs | tous |
| GET | `/api/stock/alertes` | Articles en rupture ou au seuil, avec la date de l'alerte | tous |
| GET | `/api/stock/mouvements?q=&produitId=&type=&du=&au=&page=&size=` | Écritures de stock | ADMIN |
| POST | `/api/stock/casses` | Déclarer une casse `{ produitId, quantite, motif }` | tous |
| DELETE | `/api/stock/casses/{mouvementId}` | Annuler une casse | ADMIN |
| GET | `/api/achats?q=&fournisseurId=&du=&au=&page=&size=` · `/api/achats/{id}` | Factures d'achat / détail | tous |
| POST | `/api/achats` | Enregistrer un achat (entrée en stock + CMUP) | ADMIN |
| DELETE | `/api/achats/{id}?motif=` | Supprimer un achat (sortie du stock) | ADMIN |
| GET | `/api/ventes?q=&du=&au=&page=&size=` · `/api/ventes/{id}` | Ventes / détail | tous |
| POST | `/api/ventes` | Enregistrer une vente (stock déduit) | tous |
| DELETE | `/api/ventes/{id}?motif=` | Supprimer une vente (retour en stock) | ADMIN |
| GET | `/api/dashboard` | Indicateurs du tableau de bord | ADMIN |
| GET | `/api/charges?mois=2026-12` | Salaires, charges et résultat du mois | ADMIN |
| POST / PUT / DELETE | `/api/charges[/{id}]` | Gérer les charges `{ type, libelle, montant, dateCharge }` | ADMIN |
| GET | `/api/parametres` | Coordonnées de la boutique pour les factures | tous |
| GET | `/api/application` · `/api/application/logo` | Nom, description, devise, couleur et logo | public |
| PUT | `/api/application` | Modifier nom, description, MF, e-mail, téléphone, devise, couleur (`#RRGGBB`) | ADMIN |
| POST / DELETE | `/api/application/logo` | Importer un logo (champ `fichier`) / revenir au logo par défaut | ADMIN |

Exemple :

```powershell
curl.exe -X POST http://localhost:8080/api/auth/login -H "Content-Type: application/json" -d '{\"username\":\"admin\",\"password\":\"admin123\"}'
```

---

## Configuration

Backend : `darcraft-backend/src/main/resources/application.properties`

| Propriété | Défaut | Rôle |
|---|---|---|
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/darcraft_erp…` | Connexion à la base (créée si absente) |
| `spring.datasource.username` / `password` | `${DB_USERNAME:root}` / `${DB_PASSWORD:}` | Identifiants, par variables d'environnement |
| `darcraft.security.jwt-secret` | `${JWT_SECRET:…}` | Clé de signature JWT (32 caractères minimum), **à changer en production** |
| `darcraft.security.jwt-expiration-hours` | `8` | Durée de validité du jeton |
| `darcraft.security.cors-origins` | `http://localhost:4200` | Origine autorisée du frontend |
| `darcraft.demo-data` | `true` | Données de démonstration au premier démarrage |
| `darcraft.vente.timbre-fiscal` | `0.000` | Droit de timbre par vente (TND), 0 = désactivé |
| `spring.servlet.multipart.max-file-size` | `5MB` | Taille maximale du logo importé |
| `darcraft.societe.*` | nom « Boutique Name », description, téléphone, e-mail, MF de démonstration | Valeurs initiales, copiées une seule fois dans les paramètres de l'application |

Frontend : l'URL de l'API (`http://localhost:8080/api`) est dans `darcraft-frontend/src/environments/environment*.ts`.

---

## Business Intelligence

- Menu **Power BI** (administrateur) : pages **Dashboard Achat** et **Dashboard Vente**, prêtes à accueillir les rapports **Power BI** (`darcraft-frontend/src/app/features/reporting/`).
- Dossier **`BI/`** : scripts **SQL Server 2016+** (structure uniquement), à exécuter dans cet ordre :
  1. `StagingArea_DraftCraft.sql` : base de transit `StagingArea_DraftCraft`, copie brute des tables utiles de la base de l'application (`STG_Produits`, `STG_Ventes`, `STG_Lignes_Vente`…), sans contrainte, avec la date de chargement ;
  2. `DWH_DraftCraft.sql` : entrepôt `DWH_DraftCraft`, schéma `dwh`, **modèle en étoile** avec 2 tables de faits (`Fact_Achat`, `Fact_Vente`, grain = une ligne de facture) et 5 dimensions (`Dim_Date`, `Dim_Produit`, `Dim_Fournisseur`, `Dim_Utilisateur`, `Dim_ModePaiement`).
- L'ETL qui alimente ces bases (ex. SSIS) n'est pas fourni.

> ⚠️ Les deux scripts recréent leurs tables : leur contenu est supprimé.

---

## Structure du projet

```
Mini-ERP-Project/
├── README.md
├── docker-compose.yml          MySQL 8 (optionnel)
├── BI/                         scripts SQL Server : Staging Area + Data Warehouse
├── sauvegardes/                sauvegardes locales de la base (ignoré par git)
├── darcraft-backend/           API Spring Boot
│   ├── pom.xml
│   ├── mvnw, mvnw.cmd
│   └── src/
│       ├── main/java/tn/darcraft/erp/       modules métier (voir Architecture)
│       ├── main/resources/application.properties
│       └── test/java/tn/darcraft/erp/       tests unitaires
└── darcraft-frontend/          application Angular
    ├── angular.json
    ├── public/                 logo par défaut, favicon
    └── src/
        ├── environments/       URL de l'API
        ├── styles.scss         styles globaux (couleurs, tableaux, formulaires, impression)
        └── app/
            ├── core/           modèles, services HTTP, intercepteur JWT, guards, i18n,
            │                   devise.ts (devise des montants), couleur.ts (couleur de l'application)
            ├── shared/         FastTab, FactBox, recherche d'articles, sélection d'articles,
            │                   dialogues, pagination, badges, pipe TND, logo, notifications,
            │                   _bandeau.scss et _domaines.scss (bandeau et icônes de l'Accueil / Tableau de bord)
            ├── layout/         barre de navigation, menu du profil et recherche Alt+Q
            └── features/       auth, accueil, dashboard, ventes, achats, fournisseurs, produits,
                                stock, charges, reporting, administration, utilisateurs, profil
```

---

## Tests et build

Tests unitaires du backend :

```powershell
cd darcraft-backend; .\mvnw.cmd test
```

Ils couvrent les calculs monétaires (HT, TVA, TTC, arrondi au millime), le CMUP, le SKU, les codes-barres EAN-13, la casse (sortie, stock insuffisant, annulation), le salaire des vendeurs et les messages FR / EN de l'API.

Build de production du frontend (dans `darcraft-frontend/dist/darcraft-frontend/browser`) :

```powershell
cd darcraft-frontend; npx ng build
```

JAR exécutable du backend (`target/darcraft-backend-0.0.1-SNAPSHOT.jar`, à lancer avec `java -jar`) :

```powershell
cd darcraft-backend; .\mvnw.cmd clean package
```

---

## Dépannage

| Problème | Solution |
|---|---|
| `Communications link failure` au démarrage du backend | La base n'est pas démarrée (XAMPP ou Docker) ou n'écoute pas sur le port 3306 |
| `Access denied for user 'root'` | Définir `DB_PASSWORD` avec le bon mot de passe |
| Avertissement `HHH000511 … 5.5.5 version … is no longer supported` | Normal avec MariaDB (XAMPP) : l'application fonctionne. MySQL 8 (Docker) supprime l'avertissement |
| Le frontend affiche « Serveur injoignable » | Démarrer le backend (port 8080) |
| Un compte de démonstration est refusé | Les comptes ne sont créés que sur une base vide ; utilisez le mot de passe actuel ou faites-le réinitialiser par un administrateur (menu du profil → Administration → Utilisateurs) |
| Erreur CORS dans le navigateur | Ouvrir le frontend sur `http://localhost:4200` ou ajouter l'origine dans `darcraft.security.cors-origins` |
| Retour à la page de connexion | Le jeton JWT expire après 8 h : se reconnecter |

---

## Pistes d'amélioration

- Réception partielle des commandes et retours fournisseurs.
- Avoirs au lieu de la suppression des factures, export comptable.
- Paiements multiples et échéancier.
- Impression des étiquettes code-barres.
- Création de la facture d'achat directement depuis la page À commander.
- Photos des articles, gestion de plusieurs boutiques.
- Export PDF / Excel des états et rapports mensuels.
- Alimentation automatique du Data Warehouse (ETL) et intégration des rapports Power BI.
- Tests d'intégration (Testcontainers) et intégration continue.
