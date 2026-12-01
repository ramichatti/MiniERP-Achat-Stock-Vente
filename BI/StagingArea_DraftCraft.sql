/* ==========================================================================================
   DarCraft — Business Intelligence
   Script 1/2 : STAGING AREA (structure uniquement)                         SQL Server 2016+

   Rôle      : zone de transit entre la base de l'application (MySQL « darcraft_erp ») et le
               Data Warehouse (DWH_DraftCraft). L'ETL (ex. SSIS) copie ici les tables sources
               telles quelles, puis alimente les dimensions et les faits Fact_Achat / Fact_Vente.
   Principe  : copie brute des tables utiles, mêmes noms de colonnes que la source, aucune clé
               ni contrainte (les données sont contrôlées au chargement du DWH).
               Chaque table reçoit la date de chargement (DateChargement).
   Attention : le script recrée les tables : leur contenu est supprimé.
   ========================================================================================== */

IF DB_ID(N'StagingArea_DraftCraft') IS NULL
    CREATE DATABASE StagingArea_DraftCraft;
GO

USE StagingArea_DraftCraft;
GO

DROP TABLE IF EXISTS dbo.STG_Lignes_Vente;
DROP TABLE IF EXISTS dbo.STG_Ventes;
DROP TABLE IF EXISTS dbo.STG_Lignes_Commande_Achat;
DROP TABLE IF EXISTS dbo.STG_Commandes_Achat;
DROP TABLE IF EXISTS dbo.STG_Produits;
DROP TABLE IF EXISTS dbo.STG_Categories;
DROP TABLE IF EXISTS dbo.STG_Fournisseurs;
DROP TABLE IF EXISTS dbo.STG_Utilisateurs;
GO

/* ------------------------------------------------------------------------------------------
   Référentiels
   ------------------------------------------------------------------------------------------ */

-- Source : categories
CREATE TABLE dbo.STG_Categories (
    id              BIGINT          NULL,
    nom             NVARCHAR(80)    NULL,
    description     NVARCHAR(255)   NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Categories_DateChargement DEFAULT (SYSDATETIME())
);
GO

-- Source : fournisseurs
CREATE TABLE dbo.STG_Fournisseurs (
    id                BIGINT          NULL,
    code              NVARCHAR(20)    NULL,
    raison_sociale    NVARCHAR(150)   NULL,
    matricule_fiscal  NVARCHAR(30)    NULL,
    contact           NVARCHAR(100)   NULL,
    telephone         NVARCHAR(30)    NULL,
    email             NVARCHAR(120)   NULL,
    adresse           NVARCHAR(255)   NULL,
    ville             NVARCHAR(80)    NULL,
    gouvernorat       NVARCHAR(40)    NULL,
    specialite        NVARCHAR(100)   NULL,
    notes             NVARCHAR(500)   NULL,
    actif             BIT             NULL,
    created_at        DATETIME2(6)    NULL,
    updated_at        DATETIME2(6)    NULL,
    DateChargement    DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Fournisseurs_DateChargement DEFAULT (SYSDATETIME())
);
GO

-- Source : produits (articles)
CREATE TABLE dbo.STG_Produits (
    id              BIGINT          NULL,
    reference       NVARCHAR(30)    NULL,
    designation     NVARCHAR(150)   NULL,   -- nom de l'article
    description     NVARCHAR(1000)  NULL,
    couleur         NVARCHAR(50)    NULL,
    design          NVARCHAR(80)    NULL,
    origine         NVARCHAR(80)    NULL,
    matiere         NVARCHAR(80)    NULL,
    unite           NVARCHAR(20)    NULL,
    prix_achatht    DECIMAL(12, 3)  NULL,   -- coût unitaire (CMUP)
    prix_venteht    DECIMAL(12, 3)  NULL,
    taux_tva        DECIMAL(5, 2)   NULL,
    quantite_stock  INT             NULL,
    actif           BIT             NULL,
    categorie_id    BIGINT          NULL,
    fournisseur_id  BIGINT          NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Produits_DateChargement DEFAULT (SYSDATETIME())
);
GO

-- Source : utilisateurs (vendeurs, saisie des achats) — le mot de passe n'est pas repris
CREATE TABLE dbo.STG_Utilisateurs (
    id              BIGINT          NULL,
    username        NVARCHAR(50)    NULL,
    nom             NVARCHAR(60)    NULL,
    prenom          NVARCHAR(60)    NULL,
    email           NVARCHAR(120)   NULL,
    role            NVARCHAR(20)    NULL,   -- ADMIN, EMPLOYE
    actif           BIT             NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Utilisateurs_DateChargement DEFAULT (SYSDATETIME())
);
GO

/* ------------------------------------------------------------------------------------------
   Achats (sources de Fact_Achat)
   ------------------------------------------------------------------------------------------ */

-- Source : commandes_achat (factures d'achat)
CREATE TABLE dbo.STG_Commandes_Achat (
    id              BIGINT          NULL,
    numero          NVARCHAR(30)    NULL,   -- ACH-2026-00001
    date_commande   DATE            NULL,   -- date d'achat
    date_reception  DATETIME2(6)    NULL,   -- entrée en stock
    fournisseur_id  BIGINT          NULL,
    cree_par_id     BIGINT          NULL,
    montant_total   DECIMAL(14, 3)  NULL,
    notes           NVARCHAR(500)   NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Commandes_Achat_DateChargement DEFAULT (SYSDATETIME())
);
GO

-- Source : lignes_commande_achat (montant de ligne = quantité x prix unitaire)
CREATE TABLE dbo.STG_Lignes_Commande_Achat (
    id              BIGINT          NULL,
    commande_id     BIGINT          NULL,
    produit_id      BIGINT          NULL,
    quantite        INT             NULL,
    prix_unitaire   DECIMAL(12, 3)  NULL,
    montant_ligne   DECIMAL(14, 3)  NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Lignes_Commande_Achat_DateChargement DEFAULT (SYSDATETIME())
);
GO

/* ------------------------------------------------------------------------------------------
   Ventes (sources de Fact_Vente)
   ------------------------------------------------------------------------------------------ */

-- Source : ventes (factures de vente)
CREATE TABLE dbo.STG_Ventes (
    id              BIGINT          NULL,
    numero          NVARCHAR(30)    NULL,   -- FAC-2026-00001
    date_vente      DATETIME2(6)    NULL,
    mode_paiement   NVARCHAR(20)    NULL,   -- ESPECES, CARTE_BANCAIRE, CHEQUE, VIREMENT
    vendeur_id      BIGINT          NULL,
    totalht         DECIMAL(14, 3)  NULL,
    totaltva        DECIMAL(14, 3)  NULL,
    timbre_fiscal   DECIMAL(8, 3)   NULL,
    totalttc        DECIMAL(14, 3)  NULL,
    notes           NVARCHAR(500)   NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Ventes_DateChargement DEFAULT (SYSDATETIME())
);
GO

-- Source : lignes_vente (prix TTC saisi ; montant de ligne = quantité x prix unitaire)
CREATE TABLE dbo.STG_Lignes_Vente (
    id              BIGINT          NULL,
    vente_id        BIGINT          NULL,
    produit_id      BIGINT          NULL,
    reference       NVARCHAR(30)    NULL,
    designation     NVARCHAR(150)   NULL,
    quantite        INT             NULL,
    prix_unitaire   DECIMAL(12, 3)  NULL,   -- TTC
    taux_tva        DECIMAL(5, 2)   NULL,
    montantht       DECIMAL(14, 3)  NULL,
    montanttva      DECIMAL(14, 3)  NULL,
    montantttc      DECIMAL(14, 3)  NULL,
    created_at      DATETIME2(6)    NULL,
    updated_at      DATETIME2(6)    NULL,
    DateChargement  DATETIME2(0)    NOT NULL CONSTRAINT DF_STG_Lignes_Vente_DateChargement DEFAULT (SYSDATETIME())
);
GO
