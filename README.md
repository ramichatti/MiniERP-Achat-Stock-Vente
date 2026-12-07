<div align="center">

# Mini-ERP — Gestion Commerciale d'une PME

**Application web de gestion commerciale pour les petites et moyennes entreprises**

Achats · Stock · Ventes au comptoir · Charges et salaires · Alertes email · Power BI · Utilisateurs

Spring Boot 4 · Angular 21 · MySQL · JWT · Français / English / العربية

</div>

---

## Sommaire

1. [Présentation](#présentation)
2. [Captures d'écran](#captures-décran)
3. [Stack technique](#stack-technique)
4. [Installation et lancement](#installation-et-lancement)
5. [Fonctionnalités](#fonctionnalités)
6. [Rôles et permissions](#rôles-et-permissions)
7. [Sécurité](#sécurité)
8. [Règles métier](#règles-métier)
9. [Architecture](#architecture)
10. [Modèle de données](#modèle-de-données)
11. [API REST](#api-rest)
12. [Configuration](#configuration)
13. [Business Intelligence](#business-intelligence)
14. [Structure du projet](#structure-du-projet)
15. [Tests et build](#tests-et-build)
16. [Dépannage](#dépannage)
17. [Pistes d'amélioration](#pistes-damélioration)

---

## Présentation

Ce **Mini-ERP** couvre la gestion commerciale quotidienne d'une PME qui achète des articles à des fournisseurs et les revend au comptoir. Il suit tout le cycle **fournisseur → achat → stock → vente**, puis calcule les salaires, les charges et le résultat du mois.

Les données de démonstration décrivent une boutique d'artisanat tunisien (poterie, tapis, cuivre, bijoux, bois d'olivier…), mais rien n'est propre à ce métier : le nom, le logo, la couleur, la devise et les coordonnées de l'entreprise se règlent dans l'application.

| Domaine | Ce que fait l'application |
|---|---|
| **Achats** | La facture du fournisseur est saisie ; à la validation, les articles entrent **immédiatement** en stock et le **coût moyen unitaire pondéré (CMUP)** est recalculé. |
| **Stock** | Le stock ne bouge que par trois écritures tracées : **Entrée achat (+)**, **Sortie vente (−)** et **Sortie casse (−)**. Un **seuil** signale chaque article avant la rupture ; la page **À commander** prépare les bons de commande. |
| **Ventes** | Vente au comptoir validée immédiatement : articles saisis par SKU, nom ou **scan du code-barres**, prix TTC saisi par le vendeur, facture A4 avec le **montant en toutes lettres**. |
| **Charges et salaires** | **Salaire des vendeurs** calculé sur leurs ventes (commission), charges d'électricité, d'internet et d'eau, **résultat du mois**. |
| **Pilotage** | Page d'accueil pour chaque rôle, tableau de bord avec graphiques, notifications de stock, **alertes email** à l'administrateur, tableaux **Power BI** (dont un exemple intégré). |
| **Réclamations** | L'employé signale un problème (stock, vente, matériel, paie…) ; l'administrateur le **prend en charge**, puis le **résout ou le rejette** avec une réponse. |
| **Administration** | Comptes et rôles, paramètres de l'entreprise, **modules activables** (comme un vrai ERP), **3 styles d'interface**, email d'envoi, **confirmation par mot de passe ou Face ID** pour les actions sensibles. |
| **Profil** | **Photo de profil** (recadrage) et **connexion par Face ID** avec la caméra ; badge « vérifié » sur les photos des comptes qui l'utilisent. |

L'interface s'inspire de **Microsoft Dynamics 365 Business Central** et existe en **français**, en **anglais** et en **arabe**.

---

## Captures d'écran

> Captures prises avec les **données de démonstration** (administrateur **Rami Chatti**).

![Tableau de bord](docs/captures/03-tableau-de-bord.png)

| Connexion (mot de passe ou Face ID) | Accueil |
|---|---|
| ![Connexion](docs/captures/01-connexion.png) | ![Accueil](docs/captures/02-accueil.png) |
| **Nouvelle vente** (scan du code-barres) | **Factures de vente** |
| ![Nouvelle vente](docs/captures/04-nouvelle-vente.png) | ![Factures de vente](docs/captures/05-factures-vente.png) |
| **Nouvel achat** (entrée en stock, CMUP) | **Articles** |
| ![Nouvel achat](docs/captures/06-nouvel-achat.png) | ![Articles](docs/captures/07-articles.png) |
| **État du stock** | **À commander** |
| ![État du stock](docs/captures/08-etat-stock.png) | ![À commander](docs/captures/09-a-commander.png) |
| **Salaires et charges** | **Confirmation administrateur** (mot de passe ou Face ID) |
| ![Salaires et charges](docs/captures/10-charges.png) | ![Confirmation administrateur](docs/captures/11-confirmation-admin.png) |
| **Utilisateurs** (photo, badge Face ID vérifié) | **Réclamations** (suivi et réponse) |
| ![Utilisateurs](docs/captures/12-utilisateurs.png) | ![Réclamations](docs/captures/13-reclamations.png) |
| **Power BI** (rapport d'exemple intégré) | **Modules activables** |
| ![Power BI](docs/captures/14-power-bi.png) | ![Modules](docs/captures/15-modules.png) |
| **Apparence** (style, couleur, police, icônes) | **Mon profil** (photo, Face ID) |
| ![Apparence](docs/captures/16-apparence.png) | ![Mon profil](docs/captures/17-profil.png) |
| **Déclarer une casse** (employé) | **Thème sombre** |
| ![Déclarer une casse](docs/captures/18-declarer-casse.png) | ![Thème sombre](docs/captures/19-theme-sombre.png) |
| **Interface en arabe** | |
| ![Interface en arabe](docs/captures/20-arabe.png) | |

---

## Stack technique

| Couche | Technologies |
|---|---|
| Backend | Java 17, **Spring Boot 4.1**, Spring Web MVC, Spring Data JPA (Hibernate 7), Spring Security + OAuth2 Resource Server (JWT HS256), Bean Validation, **Spring Mail** (SMTP), Lombok |
| Base de données | **MySQL 8** (Docker) ou **MariaDB** (XAMPP) |
| Frontend | **Angular 21** (composants standalone, signals, zoneless, control flow `@if` / `@for`), Reactive Forms, RxJS, **Chart.js**, Bootstrap Icons |
| BI | SQL Server 2016+ (Staging Area, ODS, Data Warehouse en étoile), Power BI |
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

**Option A : cloner avec Git** (recommandé, permet de récupérer les mises à jour avec `git pull`) :

```powershell
git clone https://github.com/ramichatti/MiniERP-Achat-Stock-Vente.git
```

```powershell
cd MiniERP-Achat-Stock-Vente
```

**Option B : télécharger le ZIP** : sur la page GitHub, **Code → Download ZIP**, puis décompresser. Une copie ZIP ne se met pas à jour avec `git pull`.

### 1. Démarrer la base de données (port 3306)

**Option A : XAMPP.** Démarrez **MySQL** depuis le panneau XAMPP (utilisateur `root`, mot de passe vide).

**Option B : Docker.** À la racine du projet :

```powershell
docker compose up -d
```

Le mot de passe `root` du conteneur est `root` : définissez `DB_PASSWORD` avant de lancer le backend (étape 2).

La base `darcraft_erp` est créée automatiquement au premier démarrage du backend.

### 2. Lancer le backend (Spring Boot, port 8080)

```powershell
cd Backend
```

```powershell
.\mvnw.cmd spring-boot:run
```

Avec Docker (mot de passe `root`) :

```powershell
$env:DB_PASSWORD = "root"; .\mvnw.cmd spring-boot:run
```

Sous Linux ou macOS : `./mvnw spring-boot:run`. Le backend est prêt quand le journal affiche `Tomcat started on port 8080`.

### 3. Lancer le frontend (Angular, port 4200)

Dans un second terminal :

```powershell
cd Frontend
```

```powershell
npm install
```

```powershell
npm start
```

Ouvrez **http://localhost:4200** : la page de connexion s'affiche. Après connexion, l'administrateur comme l'employé arrivent sur la page **Accueil**.

### 4. Configurer l'envoi des emails (facultatif)

Les emails servent au **mot de passe oublié** et aux **alertes de l'administrateur**. Le plus simple : **menu du profil → Administration → Paramètres de l'application → Emails et alertes**, saisir l'adresse Gmail de l'entreprise et un **mot de passe d'application** Google (validation en 2 étapes obligatoire), puis **Envoyer un test**.

Valeur par défaut au démarrage, **à ne jamais versionner** : `Backend/config/application.properties` (dossier ignoré par git, lu automatiquement) :

```properties
spring.mail.username=adresse@gmail.com
spring.mail.password=xxxx xxxx xxxx xxxx
```

Les variables `MAIL_USERNAME` / `MAIL_PASSWORD` fonctionnent aussi ; autre fournisseur que Gmail : `MAIL_HOST` et `MAIL_PORT`. Sans compte d'envoi, aucun email ne part : le code de réinitialisation est écrit dans le journal du backend.

### Comptes de démonstration

| Rôle | Nom | Identifiant | Mot de passe | Commission |
|---|---|---|---|---|
| Administrateur (unique) | **Rami Chatti** | `admin` | `admin123` | — |
| Employé | Amira Ben Salah | `employe` | `employe123` | 10 % |
| Employé | Yassine Gharbi | `yassine` | `employe123` | 8 % |

La connexion accepte le **nom d'utilisateur ou l'adresse e-mail**.

> Ces comptes ne sont créés qu'au **premier démarrage sur une base vide**. Changez les mots de passe (page **Mon profil**) avant toute utilisation réelle.

### Données de démonstration

Avec `darcraft.demo-data=true` (valeur par défaut), le premier démarrage remplit la base de **données fictives** qui couvrent toutes les fonctions :

| Données | Contenu |
|---|---|
| Catégories | 8 catégories et 20 sous-catégories (Poterie & Céramique › Plats & assiettes, Tapis & Mergoum › Tapis noués…) |
| Fournisseurs | 9 ateliers tunisiens (Nabeul, Sejnane, Kairouan, Médina de Tunis, Djerba, Sfax…) avec matricule fiscal |
| Articles | 25 articles `PRD-00001` à `PRD-00025` : sous-catégorie, couleur, design, fournisseur, seuil, code-barres EAN-13 `619…` |
| Achats | Un stock d'ouverture par fournisseur (il y a 50 jours) et 5 réassorts récents |
| Ventes | Environ 65 ventes sur 45 jours, avec les 4 modes de paiement |
| Casses | 4 articles cassés en magasin (`CAS-2026-00001`…) avec leur motif |
| Charges | Internet, électricité et eau des 3 derniers mois, et une charge « Autre » |
| Alertes | Quelques articles en rupture ou sous leur seuil (notifications, page **À commander**) |
| Réclamations | 4 réclamations des employés (`REC-2026-00001`…) : une ouverte, une en cours, une résolue, une rejetée |
| Power BI | Le tableau **« Exemple – Analyse des ventes »** (rapport intégré, sans compte Power BI) |

Le jeu de données est reproductible (graine fixe) : voir `config/DataInitializer.java`. Pour démarrer avec une base vide (seul le compte `admin` est créé), mettez `darcraft.demo-data=false` **avant** le premier lancement.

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

> Les **paramètres de l'application** (nom, logo, coordonnées, devise, couleur, email d'envoi) et les **comptes** sont supprimés avec la base.

---

## Fonctionnalités

### Interface

| Élément | Description |
|---|---|
| **Navigation** | **Barre latérale** par défaut (Accueil, Tableau de bord, Ventes, Achats, Stock, Charges, Réclamations, Power BI), repliable ; chaque utilisateur peut choisir une **barre en haut** à menus déroulants dans son menu du profil. Sur téléphone, les menus s'ouvrent avec ☰ |
| **Recherche « Que voulez-vous faire ? »** (**Alt+Q** ou Ctrl+K) | Pages et tâches, **articles** (SKU, code-barres, nom, catégorie, avec le stock) et **factures** de vente et d'achat ; accents ignorés, navigation au clavier |
| **Notifications** | Articles en **rupture** (rouge) ou **sous le seuil** (jaune) |
| **Menu du profil** | Avatar, nom, rôle, dernière connexion · Mon profil · **Administration** (Utilisateurs, Paramètres de l'application) pour l'administrateur · **Langue FR / EN / AR** · mode **clair / sombre** · navigation · Se déconnecter |
| **Commission dans la barre** | Chaque employé voit sa commission (%) et le montant gagné ce mois, si l'administrateur l'a autorisé |
| **Pages de liste** | Barre de commandes (Nouveau, Modifier, Supprimer…), recherche, **vues** (Aujourd'hui, 7 jours, En rupture…), filtres, pagination |
| **FactBox** | Volet qui détaille l'article, le fournisseur ou le document sélectionné |
| **Documents** | Sections repliables (**FastTabs** : Général, Lignes…), totaux en bas des lignes, impression A4 |
| **Lignes de document** | Saisie par **SKU**, nom ou **scan du code-barres**, action **« Sélectionner des articles »** (choix multiple avec quantités) |

Interface responsive (ordinateur, tablette, téléphone), couleur d'accent réglable, mode sombre, **3 styles d'interface** (Classique, Moderne, Épuré) appliqués à toute l'application.

### Langues : français, anglais, arabe

- Toute l'interface existe en **français**, en **anglais** et en **arabe** : menus, pages, messages, titres des onglets.
- Choix sur la page de connexion, dans le menu du profil et sur la page Mon profil (**FR · EN · AR**) ; mémorisé dans le navigateur.
- En arabe, la **mise en page reste celle du français** (menu à gauche) ; chaque texte arabe s'écrit de droite à gauche, la ponctuation et les textes mixtes (« تلقائي (FAC-…) ») restent dans le bon ordre.
- Dates, nombres et montants suivent la langue : `1 234,500 DT` en français, `1,234.500 DT` en anglais.
- Les messages d'erreur du backend sont traduits selon l'en-tête `Accept-Language` (`fr`, `en`, `ar`).
- Fonctionnement : le texte français sert de clé ; dictionnaires `Frontend/src/app/core/i18n/en.ts` et `ar.ts` ; backend : `common/i18n/Messages.java`.

### Authentification et utilisateurs

- Connexion par **nom d'utilisateur ou e-mail** ; **jeton JWT** (HMAC-SHA256, valable 8 h) ; mots de passe chiffrés avec **BCrypt**.
- Deux rôles : **`ADMIN`** et **`EMPLOYE`**.
- **Mot de passe oublié** en 3 étapes : nom d'utilisateur ou e-mail → **code à 6 chiffres** reçu par email (valable 15 minutes) → nouveau mot de passe. La page indique l'adresse e-mail du compte, partiellement masquée (`ra********14@gmail.com`), ou « Aucun compte n'existe avec le nom d'utilisateur / l'e-mail … » ; seule l'empreinte SHA-256 du code est stockée ; au 5e code faux, le code est annulé.
- Gestion des comptes (administrateur) : création, modification, activation / désactivation, réinitialisation du mot de passe, suppression, **taux de commission**, affichage de la commission dans la barre de l'employé.
- Garde-fous : on ne peut ni se désactiver soi-même, ni supprimer le dernier administrateur actif.
- **Photo de profil** (Mon profil) : import, recadrage façon réseaux sociaux (glisser, zoom), photo 512 × 512 ; avatar par défaut sinon. Affichée partout (barre, menus, listes, factures).
- **Face ID par caméra** : dans Mon profil, la caméra s'ouvre dans un cercle façon iPhone (flèches pour guider la tête) et enregistre des **signatures du visage** (128 nombres par prise, jamais de photo). Sur la page de connexion, **« Se connecter avec Face ID »** reconnaît le compte en regardant la caméra ; l'administrateur peut aussi **confirmer son identité par Face ID** au lieu du mot de passe. Limité à 10 tentatives par minute. Les comptes avec Face ID portent un **badge « vérifié »** sur leur photo. Module désactivable.
- Page **Mon profil** : identité, informations personnelles, changement du mot de passe (indicateur de force, règles cochées pendant la saisie), préférences (langue, devise) et accès selon le rôle.

### Fournisseurs

- Fiche : code automatique (`FRN-0001`), raison sociale, **matricule fiscal** tunisien (`1234567/A/M/000`), contact, adresse, **gouvernorat** (les 24), spécialité.
- Recherche, filtre actif / inactif ; un fournisseur qui a un historique est **désactivé** au lieu d'être supprimé.

### Articles et catégories

- **Fiche article** : n° automatique (`PRD-00001`), nom, catégorie et sous-catégorie, fournisseur, description, couleur, design, code-barres, **seuil de quantité** ; coût unitaire (CMUP) et stock en lecture seule.
- **SKU** calculé à partir de la fiche, jamais stocké : `NOM-DESIGN-FOURNISSEUR-N°` (ex. `PDN-FLO-ACN-00001`).
- **Code-barres EAN-13** saisi (clé de contrôle vérifiée, unique) ou attribué automatiquement : `619` (préfixe GS1 de la Tunisie) + identifiant + clé.
- Un nouvel article commence à **0** : son stock arrive par un achat.
- **Catégories et sous-catégories** hiérarchiques avec le nombre d'articles.

### Achats

- Un achat validé est **réceptionné** aussitôt : entrée en stock + recalcul du CMUP.
- Facture d'achat `ACH-2026-00001` multi-lignes : quantité, prix unitaire, montant de ligne et **prix vendeur** facultatif (devient le prix de vente de l'article).
- Une fois le fournisseur choisi, seuls **ses articles** sont proposés.
- Facture imprimable : en-tête de l'entreprise, fournisseur, montant en lettres, zones de signature.
- Suppression (administrateur) pour corriger une erreur : les articles **sortent du stock** ; refusée s'ils ont déjà été vendus.

### Stock

- **État du stock** : valeur au coût (CMUP) et au prix de vente, alertes, ruptures, seuils.
- **Écritures de stock** (journal) : date, type, document d'origine, article, quantité ±, stock avant → après, motif, utilisateur.
- **Trois types d'écriture seulement** : Entrée achat (+), Sortie vente (−), Sortie casse (−).
- **Déclarer une casse** (administrateur **et employé**) : article, quantité (au plus le stock), **motif obligatoire**, perte estimée (quantité × CMUP). N° `CAS-2026-00001`. L'administrateur et l'employé peuvent **annuler** une casse : l'article revient en stock.
- **À commander** : articles en rupture ou au seuil, **regroupés par fournisseur**, **quantité suggérée** modifiable, coût estimé, **bon de commande** par fournisseur à imprimer ou enregistrer en PDF.
- Verrou optimiste (`@Version`) sur les articles contre les accès simultanés.

### Ventes

- **Vente au comptoir** : lignes par SKU, nom, **scan à la douchette** ou « Sélectionner des articles » ; quantité, **prix unitaire saisi par le vendeur**, mode de paiement (espèces, carte, chèque, virement), contrôle du stock disponible.
- Un article scanné une deuxième fois voit sa **quantité augmenter**.
- Le **prix vendeur** s'affiche comme repère, **masqué par défaut** (bouton œil) pour que le client ne le voie pas ; il n'apparaît jamais sur la facture.
- Une vente enregistrée est validée et le stock est déduit immédiatement.
- Prix **TTC** ; montant total = somme des lignes ; TVA calculée en interne pour les statistiques.
- **Facture** `FAC-2026-00001` imprimable avec « Arrêtée la présente facture à la somme de … ».
- Suppression (administrateur) : les articles **reviennent en stock**.

### Charges et salaires

- Page **Charges** (administrateur), un **mois** à la fois.
- **Salaire des employés** calculé sur leurs ventes : `(prix de vente − prix vendeur) × quantité × commission %`, jamais négatif ; taux réglable dans la grille.
- **Charges** : électricité, internet, eau, « Autre » (libellé obligatoire).
- **Résultat du mois** = ventes − achats − salaires − charges.

### Alertes email à l'administrateur

- Un email professionnel à chaque **casse déclarée** : article, quantité, motif, perte estimée, déclarant.
- Un email quand un article **atteint son seuil ou tombe en rupture** : liste « À commander » complète, groupée par fournisseur, avec quantités suggérées et coût estimé.
- Destinataires au choix (vide = adresse d'envoi), chaque type activable, bouton **« Envoyer la liste « À commander » maintenant »**.
- Envoi en arrière-plan, seulement après l'enregistrement réussi : une erreur d'envoi ne bloque jamais une vente ni une casse.

### Réclamations

- **Employé** : « Nouvelle réclamation » (objet, catégorie : Stock, Vente, Matériel, Paie et commission, Horaires, Autre ; priorité : Basse à Urgente ; description), suivi de ses réclamations et de la réponse ; annulation tant qu'elle n'est pas prise en charge.
- **Administrateur** : toutes les réclamations, onglets Ouvertes / En cours / Résolues / Rejetées, **prise en charge**, **résolution** ou **rejet** avec une réponse obligatoire, réouverture.
- Suivi en 3 étapes (créée → prise en charge → résolue ou rejetée), numéro `REC-2026-00001`, badge dans le menu (à traiter / en attente de réponse).

### Accueil et tableau de bord

- **Accueil** (tous) : bandeau de bienvenue (salutation selon l'heure, prénom, logo) et **8 actions rapides** selon le rôle.
- **Tableau de bord** (administrateur) :
  - **Activités** : ventes du mois (tendance), achats, **gain net**, ventes du jour, charges, casses, valeur du stock, ruptures ;
  - **Analyse** : graphique **Chart.js** des 30 derniers jours et carte **Bilan** (mois, année, depuis le début) ;
  - **Activité récente** : dernières ventes et achats, meilleures ventes, ruptures, charges, casses.

### Paramètres de l'application (administrateur)

Page en sections, avec **aperçu en direct** :

| Section | Contenu |
|---|---|
| **Général** | Logo (glisser-déposer, PNG / JPEG / GIF, 5 Mo max), nom (« Entreprise Name » par défaut) et description |
| **Apparence** | **Style de l'interface** (Classique, Moderne, Épuré) pour toutes les pages, 9 couleurs ou couleur personnalisée (contraste vérifié), **police du texte**, **style des icônes** (contour / plein), devise (TND par défaut, EUR, USD, GBP, MAD, DZD) |
| **Modules** | Activer ou désactiver **Ventes, Achats, Stock, Charges, Power BI, Réclamations, Connexion par Face ID** : un module désactivé disparaît des menus, de l'accueil, du tableau de bord et de toutes les pages, et ses API répondent `403` (données conservées) |
| **Factures** | Matricule fiscal, téléphone et e-mail imprimés en en-tête |
| **Emails et alertes** | Compte Gmail d'envoi, mot de passe d'application (masqué ; l'œil l'affiche 30 s après le mot de passe administrateur), email de test, destinataires et types d'alertes |
| **Employés** | Commission et montant du mois de chaque employé, affichage dans sa barre activable |

Barre flottante **« Modifications non enregistrées »** avec Annuler / Enregistrer. Nom et logo apparaissent dans la barre, sur la page de connexion, dans l'onglet du navigateur et sur les factures.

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
| Stock : état, alertes, page À commander (sans coûts) | ✅ | ✅ |
| Stock : quantités à commander, coût estimé, bon de commande | ✅ | ❌ |
| Stock : déclarer une casse | ✅ | ✅ |
| Stock : écritures de stock, annuler une casse | ✅ | ✅ |
| Sa propre commission du mois (barre du haut) | — | ✅ |
| Charges et salaires | ✅ | ❌ |
| Power BI | ✅ | ❌ |
| Réclamations : créer, suivre les siennes, annuler une réclamation ouverte | ✅ | ✅ |
| Réclamations : toutes, prendre en charge, résoudre, rejeter, rouvrir | ✅ | ❌ |
| Photo de profil, Face ID (Mon profil) | ✅ | ✅ |
| Modules, style de l'interface (Paramètres de l'application) | ✅ | ❌ |
| Utilisateurs, paramètres de l'application, alertes email | ✅ | ❌ |

Les droits sont vérifiés **côté serveur** (`@PreAuthorize` : un employé reçoit `403`) et reflétés **côté client** (menus, boutons, recherche, guards, actions rapides).

---

## Sécurité

| Mesure | Détail |
|---|---|
| Authentification | JWT HS256 signé par `darcraft.security.jwt-secret`, valable 8 h ; mots de passe BCrypt |
| Autorisations | `@PreAuthorize` sur chaque action réservée à l'administrateur |
| **Confirmation administrateur** | Pages et actions sensibles (utilisateurs, paramètres, email d'envoi, logo) : l'administrateur ressaisit son mot de passe dans une fenêtre de confirmation. Valable **15 minutes** ; après **5 erreurs**, bloqué 5 minutes. Côté serveur : annotation `@ConfirmationAdmin` + en-tête `X-Confirmation-Admin`, sinon `403 CONFIRMATION_REQUISE` |
| Mot de passe oublié | Code à 6 chiffres, 15 minutes, empreinte SHA-256, 5 essais ; adresse d'envoi affichée partiellement masquée |
| Secrets | Mot de passe d'application Gmail stocké en base, jamais renvoyé sans confirmation ; fichier `Backend/config/` ignoré par git |
| CORS | Origine autorisée : `darcraft.security.cors-origins` |

---

## Règles métier

| Règle | Détail |
|---|---|
| Monnaie | Dinar tunisien par défaut, **3 décimales** (millimes), arrondi `HALF_UP` identique côté serveur et client |
| Ligne de vente | Prix TTC saisi : `montant = PU × Qté` ; part HT = montant / (1 + taux de TVA) |
| Ligne d'achat | `montant = PU × Qté` ; total = somme des lignes |
| Droit de timbre | Désactivé par défaut (`darcraft.vente.timbre-fiscal=0.000`) |
| CMUP | À chaque achat : `(stock × coût actuel + qté achetée × coût net) / (stock + qté achetée)` |
| Stock | Change **uniquement** par une écriture ; jamais négatif |
| Casse | Quantité ≤ stock, motif obligatoire ; perte estimée = quantité × CMUP |
| Seuil | Article signalé quand stock ≤ seuil ; quantité suggérée = seuil − stock + 1 |
| Numérotation | Séquences annuelles sans doublon (`SELECT … FOR UPDATE`) : `FAC-2026-00001`, `ACH-2026-00001`, `CAS-2026-00001` ; codes `FRN-0001`, `PRD-00001` |
| Code-barres | EAN-13 unique ; code interne = `619` + identifiant sur 9 chiffres + clé |
| Historique | Un fournisseur ou un article qui a un historique est désactivé, pas supprimé |
| Salaire du vendeur | Par ligne : `max(0, prix unitaire − prix vendeur) × quantité × commission %`, cumulé sur le mois |
| Résultat | Gain net = ventes − achats ; résultat du mois = ventes − achats − salaires − charges |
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
    S -.async.-> M[SMTP<br/>emails]
    SEC[Spring Security<br/>JWT + rôles<br/>+ confirmation admin] -.filtre.-> C
```

Le backend est organisé **par module métier** ; chaque module suit le schéma **Entity → Repository → Service → Controller**, avec des **DTO** (`record` Java) :

```
tn.darcraft.erp
├── common        BaseEntity, calculs monétaires, pagination, numérotation, erreurs, i18n (FR/EN/AR)
├── config        SecurityConfig (JWT, CORS), WebConfig, DataInitializer (démo)
├── security      connexion, jeton, mot de passe oublié, confirmation administrateur
├── utilisateur   Utilisateur, Role (ADMIN, EMPLOYE), commission
├── fournisseur   Fournisseur
├── produit       Produit, Categorie, SousCategorie, Sku, Ean13
├── stock         MouvementStock, TypeMouvement, StockService (seul point d'entrée du stock)
├── achat         CommandeAchat, LigneCommandeAchat, AchatService (entrée en stock + CMUP)
├── vente         Vente, LigneVente, ModePaiement, VenteService (sortie de stock)
├── charge        Charge, TypeCharge, Commissions (salaires), mon salaire
├── application   paramètres, logo, email d'envoi, alertes email (envoi asynchrone)
└── dashboard     indicateurs et statistiques
```

Le frontend est découpé en `core` (modèles, services HTTP, intercepteurs JWT et confirmation, guards, i18n), `shared` (composants réutilisables), `layout` (navigation, recherche) et `features` (une page par module, chargée à la demande).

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
        int quantiteStock
        int seuilQuantite
    }
    COMMANDE_ACHAT {
        string numero UK
        date dateAchat
        decimal montantTotal
    }
    VENTE {
        string numero UK
        datetime dateVente
        enum modePaiement
        decimal totalTTC
    }
    LIGNE_VENTE {
        int quantite
        decimal prixUnitaire
        decimal prixVendeur "copie à la vente"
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
        decimal montant
        date dateCharge
    }
```

Les **18 tables** sont créées par Hibernate (`ddl-auto=update`) : `utilisateurs`, `fournisseurs`, `categories`, `sous_categories`, `produits`, `commandes_achat`, `lignes_commande_achat`, `ventes`, `lignes_vente`, `mouvements_stock`, `charges`, `reclamations`, `rapports_powerbi`, `photos_utilisateurs`, `visages_utilisateurs` (signatures Face ID), `cles_acces` (passkeys, non utilisées par l'interface), `parametres_application` (entreprise, apparence, modules, email d'envoi, alertes) et `sequences_documents` (numérotation).

---

## API REST

Toutes les routes, sauf la connexion, le mot de passe oublié et la lecture du nom / logo, exigent `Authorization: Bearer <jeton>`. Les erreurs ont le format `{ status, error, message, path, errors }`, dans la langue de `Accept-Language` (`fr`, `en`, `ar`). 🔒 = confirmation du mot de passe administrateur requise.

| Méthode | URL | Description | Rôle |
|---|---|---|---|
| POST | `/api/auth/login` | Connexion (nom d'utilisateur ou e-mail) → jeton + profil | public |
| POST | `/api/auth/mot-de-passe-oublie` · `/verifier-code` · `/reinitialiser-mot-de-passe` | Mot de passe oublié en 3 étapes | public |
| GET | `/api/auth/me` | Profil de l'utilisateur connecté | tous |
| PUT | `/api/auth/mot-de-passe` | Changer son mot de passe | tous |
| POST | `/api/auth/confirmation` | Confirmer son mot de passe administrateur | ADMIN |
| GET / POST | `/api/utilisateurs` | Lister / créer 🔒 | ADMIN |
| GET / PUT / DELETE | `/api/utilisateurs/{id}` | Détail / modifier / supprimer 🔒 | ADMIN |
| PATCH | `/api/utilisateurs/{id}/actif` · `PUT …/mot-de-passe` | Activer / réinitialiser 🔒 | ADMIN |
| PATCH | `/api/utilisateurs/{id}/commission` · `…/afficher-commission` | Taux de commission, affichage dans la barre | ADMIN |
| GET | `/api/mon-salaire?mois=` | Commission et montant du mois de l'utilisateur | tous |
| GET | `/api/fournisseurs?q=&actif=` · `/{id}` | Rechercher / détail | tous |
| POST / PUT / DELETE / PATCH | `/api/fournisseurs[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/categories` | Catégories et sous-catégories | tous |
| POST / PUT / DELETE | `/api/categories[/{id}]` · `/api/categories/sous-categories[/{id}]` | Gérer | ADMIN |
| GET | `/api/produits?q=&categorieId=&actif=&enRupture=&page=&size=` · `/selection` · `/{id}` | Recherche paginée / sélection / détail | tous |
| POST / PUT / DELETE / PATCH | `/api/produits[/{id}[/actif]]` | Gérer | ADMIN |
| GET | `/api/stock/resume` · `/api/stock/alertes` | Valorisation, ruptures et seuils | tous |
| GET | `/api/stock/mouvements?q=&produitId=&type=&du=&au=` | Écritures de stock | tous |
| POST | `/api/stock/casses` | Déclarer une casse `{ produitId, quantite, motif }` | tous |
| DELETE | `/api/stock/casses/{mouvementId}` | Annuler une casse | tous |
| GET | `/api/achats?q=&fournisseurId=&du=&au=` · `/{id}` | Factures d'achat | tous |
| POST / DELETE | `/api/achats[/{id}]` | Enregistrer (entrée en stock + CMUP) / supprimer | ADMIN |
| GET / POST | `/api/ventes` · `/api/ventes/{id}` | Ventes / enregistrer une vente | tous |
| DELETE | `/api/ventes/{id}` | Supprimer une vente (retour en stock) | ADMIN |
| GET | `/api/dashboard` | Indicateurs du tableau de bord | ADMIN |
| GET / POST / PUT / DELETE | `/api/charges[/{id}]?mois=2026-12` | Salaires, charges et résultat du mois | ADMIN |
| GET | `/api/parametres` | Coordonnées de l'entreprise pour les factures | tous |
| GET | `/api/application` · `/api/application/logo` | Nom, description, devise, couleur, logo | public |
| PUT | `/api/application` | Modifier les paramètres 🔒 | ADMIN |
| POST / DELETE | `/api/application/logo` | Importer un logo / logo par défaut 🔒 | ADMIN |
| GET / PUT | `/api/application/email` | Email d'envoi (PUT 🔒) | ADMIN |
| GET | `/api/application/email/mot-de-passe` | Afficher le mot de passe d'application 🔒 | ADMIN |
| POST | `/api/application/email/test` | Envoyer un email de test | ADMIN |
| GET / PUT | `/api/application/alertes` | Destinataires et types d'alertes | ADMIN |
| POST | `/api/application/alertes/a-commander` | Envoyer la liste « À commander » maintenant | ADMIN |
| PUT | `/api/application/modules` | Modules désactivés `{ modulesInactifs: [...] }` 🔒 | ADMIN |
| GET / POST / DELETE | `/api/photos/{id}` · `/api/photos/moi` | Photo de profil : lire / changer / retirer la sienne | tous |
| GET / PUT / DELETE | `/api/auth/visage` | Face ID de l'utilisateur connecté : état / enregistrer / supprimer | tous |
| POST | `/api/auth/visage/connexion` | Connexion par Face ID (signatures du visage) | public |
| POST | `/api/auth/visage/confirmation` | Confirmer son identité administrateur par Face ID | ADMIN |
| GET | `/api/auth/visage/utilisateurs` | Comptes avec Face ID (badge « vérifié ») | ADMIN |
| GET / POST | `/api/reclamations?statut=&q=` · `/compteurs` · `/{id}` | Réclamations (les siennes pour un employé) / créer | tous |
| PATCH | `/api/reclamations/{id}/prendre` · `/resoudre` · `/rejeter` · `/rouvrir` | Traiter une réclamation | ADMIN |
| DELETE | `/api/reclamations/{id}` | Annuler (employé, si ouverte) / supprimer (ADMIN) | tous |
| GET / POST / PUT / PATCH / DELETE | `/api/powerbi[/{id}[/actif]]` · `/menu` | Tableaux Power BI (gestion 🔒) | ADMIN |

Exemple :

```powershell
curl.exe -X POST http://localhost:8080/api/auth/login -H "Content-Type: application/json" -d '{\"username\":\"admin\",\"password\":\"admin123\"}'
```

---

## Configuration

Backend : `Backend/src/main/resources/application.properties` (valeurs locales privées : `Backend/config/application.properties`, ignoré par git).

| Propriété | Défaut | Rôle |
|---|---|---|
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/darcraft_erp…` | Connexion à la base (créée si absente) |
| `spring.datasource.username` / `password` | `${DB_USERNAME:root}` / `${DB_PASSWORD:}` | Identifiants de la base |
| `darcraft.security.jwt-secret` | `${JWT_SECRET:…}` | Clé de signature JWT, **à changer en production** |
| `darcraft.security.jwt-expiration-hours` | `8` | Validité du jeton |
| `darcraft.security.cors-origins` | `http://localhost:4200` | Origine autorisée du frontend |
| `darcraft.security.confirmation-minutes` | `15` | Validité de la confirmation administrateur |
| `spring.mail.host` / `port` | `smtp.gmail.com` / `587` | Serveur SMTP (`MAIL_HOST`, `MAIL_PORT`) |
| `spring.mail.username` / `password` | vides | Compte d'envoi par défaut (`MAIL_USERNAME`, `MAIL_PASSWORD`) |
| `darcraft.reinitialisation.duree-minutes` | `15` | Validité du code « mot de passe oublié » |
| `darcraft.frontend-url` | `http://localhost:4200` | Liens des emails d'alerte (`FRONTEND_URL`) |
| `darcraft.demo-data` | `true` | Données de démonstration au premier démarrage |
| `darcraft.vente.timbre-fiscal` | `0.000` | Droit de timbre par vente, 0 = désactivé |
| `spring.servlet.multipart.max-file-size` | `5MB` | Taille maximale du logo |
| `darcraft.societe.*` | « Entreprise Name », slogan, téléphone, e-mail, MF de démonstration | Valeurs initiales des paramètres de l'application |

Frontend : l'URL de l'API (`http://localhost:8080/api`) est dans `Frontend/src/environments/environment*.ts`.

---

## Business Intelligence

- Menu **Power BI** (administrateur) : les tableaux ajoutés dans **Administration › Power BI** (lien « Publier sur le web » de Power BI Service) s'affichent dans l'application.
- **Exemple intégré** « Analyse des ventes » (lien `exemple:ventes`) : rapport de 3 pages présenté comme dans Power BI (segments, cartes, graphiques, onglets), alimenté par les données de l'application, sans compte Power BI (`Frontend/src/app/features/reporting/`).
- Dossier **`BI/`** : scripts **SQL Server 2016+** (structure uniquement) :

| Script | Rôle |
|---|---|
| `SA.sql` | **Staging Area** `StagingArea_DraftCraft` : copie brute des tables utiles de l'application (`STG_Produits`, `STG_Ventes`, `STG_Lignes_Vente`…), sans contrainte, avec la date de chargement |
| `ODS.sql` | **Operational Data Store** : fichier prévu, encore vide (à compléter) |
| `DWH.sql` | **Data Warehouse** `DWH_DraftCraft`, schéma `dwh`, **modèle en étoile** : 2 faits (`Fact_Achat`, `Fact_Vente`, grain = une ligne de facture) et 5 dimensions (`Dim_Date`, `Dim_Produit`, `Dim_Fournisseur`, `Dim_Utilisateur`, `Dim_ModePaiement`) |

- L'ETL qui alimente ces bases (ex. SSIS) n'est pas fourni.

> ⚠️ Les scripts recréent leurs tables : leur contenu est supprimé.

---

## Structure du projet

```
MiniERP-Achat-Stock-Vente/
├── README.md
├── docker-compose.yml          MySQL 8 (optionnel)
├── docs/captures/              captures d'écran du README
├── BI/                         SA.sql, ODS.sql, DWH.sql (SQL Server)
├── sauvegardes/                sauvegardes locales de la base (ignoré par git)
├── Backend/                    API Spring Boot
│   ├── pom.xml, mvnw, mvnw.cmd
│   ├── config/                 valeurs locales privées (ignoré par git)
│   └── src/
│       ├── main/java/tn/darcraft/erp/       modules métier (voir Architecture)
│       ├── main/resources/application.properties
│       └── test/java/tn/darcraft/erp/       tests unitaires
└── Frontend/                   application Angular
    ├── angular.json
    ├── public/                 logo par défaut, favicon
    └── src/
        ├── environments/       URL de l'API
        ├── styles.scss         styles globaux (couleurs, tableaux, formulaires, impression, arabe)
        └── app/
            ├── core/           modèles, services HTTP, intercepteurs, guards, i18n (en.ts, ar.ts),
            │                   devise, couleur, thème, navigation
            ├── shared/         FastTab, FactBox, recherche et sélection d'articles, dialogues,
            │                   confirmation administrateur, langue, thème, notifications, logo
            ├── layout/         navigation (barre latérale / barre en haut), profil, recherche Alt+Q
            └── features/       auth, accueil, dashboard, ventes, achats, fournisseurs, produits,
                                stock, charges, reporting, administration, utilisateurs, profil
```

---

## Tests et build

Tests unitaires du backend :

```powershell
cd Backend; .\mvnw.cmd test
```

Ils couvrent les calculs monétaires (HT, TVA, TTC, arrondi au millime), le CMUP, le SKU, les codes-barres EAN-13, la casse (sortie, stock insuffisant, annulation), le salaire des vendeurs et les messages traduits de l'API.

Build de production du frontend (dans `Frontend/dist/darcraft-frontend/browser`) :

```powershell
cd Frontend; npx ng build
```

JAR exécutable du backend (`target/darcraft-backend-0.0.1-SNAPSHOT.jar`, à lancer avec `java -jar`) :

```powershell
cd Backend; .\mvnw.cmd clean package
```

---

## Dépannage

| Problème | Solution |
|---|---|
| `Communications link failure` au démarrage du backend | La base n'est pas démarrée (XAMPP ou Docker) ou n'écoute pas sur le port 3306 |
| `Access denied for user 'root'` | Définir `DB_PASSWORD` avec le bon mot de passe |
| Avertissement `HHH000511 … version … is no longer supported` | Normal avec MariaDB (XAMPP) : l'application fonctionne |
| « Serveur injoignable » | Démarrer le backend (port 8080) |
| Un compte de démonstration est refusé | Les comptes ne sont créés que sur une base vide ; utilisez « Mot de passe oublié » ou faites-le réinitialiser par un administrateur |
| Aucun email reçu | Configurer l'email d'envoi (Paramètres → Emails et alertes) avec un mot de passe d'application Gmail, puis **Envoyer un test** ; regarder dans les courriers indésirables |
| La fenêtre « Confirmer votre identité » revient | La confirmation administrateur dure 15 minutes : ressaisir son mot de passe |
| Erreur CORS dans le navigateur | Ouvrir le frontend sur `http://localhost:4200` ou ajouter l'origine dans `darcraft.security.cors-origins` |
| Retour à la page de connexion | Le jeton JWT expire après 8 h : se reconnecter |

---

## Pistes d'amélioration

- Réception partielle des commandes et retours fournisseurs.
- Avoirs au lieu de la suppression des factures, export comptable.
- Paiements multiples et échéancier, gestion des clients.
- Montant en toutes lettres en arabe sur les factures.
- Impression des étiquettes code-barres.
- Création de la facture d'achat directement depuis la page À commander.
- Photos des articles, plusieurs boutiques ou dépôts.
- Export PDF / Excel des états et rapports mensuels.
- Script ODS, alimentation automatique du Data Warehouse (ETL) et intégration des rapports Power BI.
- Tests d'intégration (Testcontainers) et intégration continue.
