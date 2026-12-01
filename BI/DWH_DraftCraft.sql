/* ==========================================================================================
   DarCraft — Business Intelligence
   Script 2/2 : DATA WAREHOUSE (structure uniquement)                       SQL Server 2016+

   Modèle    : schéma en étoile, alimenté depuis StagingArea_DraftCraft.
               2 tables de faits  : Fact_Achat (une ligne d'achat), Fact_Vente (une ligne de vente)
               5 dimensions       : Dim_Date, Dim_Produit, Dim_Fournisseur, Dim_Utilisateur,
                                    Dim_ModePaiement
               Dimensions communes aux deux faits : Dim_Date, Dim_Produit, Dim_Utilisateur
               → gain net (ventes - achats) par jour, mois, année, article ou catégorie dans Power BI.
   Clés      : clés de substitution (…Key) dans les dimensions ; la clé de l'application (…Id) est
               conservée comme clé métier (index unique) pour les chargements.
   Schéma    : toutes les tables sont dans le schéma « dwh » (dwh.Fact_Vente…), séparées des autres
               tables de la base : une nouvelle base SQL Server copie celles de la base « model ».
   Attention : le script recrée les tables : leur contenu est supprimé.
   ========================================================================================== */

IF DB_ID(N'DWH_DraftCraft') IS NULL
    CREATE DATABASE DWH_DraftCraft;
GO

USE DWH_DraftCraft;
GO

IF SCHEMA_ID(N'dwh') IS NULL
    EXEC (N'CREATE SCHEMA dwh');
GO

-- Faits d'abord (ils référencent les dimensions)
DROP TABLE IF EXISTS dwh.Fact_Vente;
DROP TABLE IF EXISTS dwh.Fact_Achat;
DROP TABLE IF EXISTS dwh.Dim_Date;
DROP TABLE IF EXISTS dwh.Dim_Produit;
DROP TABLE IF EXISTS dwh.Dim_Fournisseur;
DROP TABLE IF EXISTS dwh.Dim_Utilisateur;
DROP TABLE IF EXISTS dwh.Dim_ModePaiement;
GO

/* ------------------------------------------------------------------------------------------
   DIMENSIONS
   ------------------------------------------------------------------------------------------ */

-- Calendrier : une ligne par jour (DateKey au format AAAAMMJJ, ex. 20261201)
CREATE TABLE dwh.Dim_Date (
    DateKey         INT             NOT NULL,
    [Date]          DATE            NOT NULL,
    Jour            TINYINT         NOT NULL,   -- 1..31
    JourSemaine     TINYINT         NOT NULL,   -- 1 = lundi .. 7 = dimanche
    NomJour         NVARCHAR(20)    NOT NULL,   -- lundi, mardi…
    EstWeekEnd      BIT             NOT NULL,
    Semaine         TINYINT         NOT NULL,   -- semaine ISO
    Mois            TINYINT         NOT NULL,   -- 1..12
    NomMois         NVARCHAR(20)    NOT NULL,   -- janvier, février…
    AnneeMois       CHAR(7)         NOT NULL,   -- 2026-12
    Trimestre       TINYINT         NOT NULL,   -- 1..4
    Semestre        TINYINT         NOT NULL,   -- 1..2
    Annee           SMALLINT        NOT NULL,
    CONSTRAINT PK_Dim_Date PRIMARY KEY (DateKey),
    CONSTRAINT UQ_Dim_Date_Date UNIQUE ([Date])
);
GO

-- Articles, avec leur catégorie et leur fournisseur principal (dimension dénormalisée)
CREATE TABLE dwh.Dim_Produit (
    ProduitKey              INT             IDENTITY(1, 1) NOT NULL,
    ProduitId               BIGINT          NOT NULL,   -- produits.id
    Reference               NVARCHAR(30)    NOT NULL,   -- PRD-00001
    Nom                     NVARCHAR(150)   NOT NULL,
    Description             NVARCHAR(1000)  NULL,
    Couleur                 NVARCHAR(50)    NULL,
    Design                  NVARCHAR(80)    NULL,
    Origine                 NVARCHAR(80)    NULL,
    Matiere                 NVARCHAR(80)    NULL,
    Unite                   NVARCHAR(20)    NULL,
    CategorieId             BIGINT          NOT NULL,   -- categories.id
    Categorie               NVARCHAR(80)    NOT NULL,
    FournisseurPrincipalId  BIGINT          NULL,       -- fournisseurs.id
    FournisseurPrincipal    NVARCHAR(150)   NULL,
    Actif                   BIT             NOT NULL,
    DateChargement          DATETIME2(0)    NOT NULL CONSTRAINT DF_Dim_Produit_DateChargement DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Dim_Produit PRIMARY KEY (ProduitKey),
    CONSTRAINT UQ_Dim_Produit_ProduitId UNIQUE (ProduitId)
);
GO

-- Fournisseurs (ateliers et artisans)
CREATE TABLE dwh.Dim_Fournisseur (
    FournisseurKey      INT             IDENTITY(1, 1) NOT NULL,
    FournisseurId       BIGINT          NOT NULL,   -- fournisseurs.id
    Code                NVARCHAR(20)    NOT NULL,   -- FRN-0001
    RaisonSociale       NVARCHAR(150)   NOT NULL,
    MatriculeFiscal     NVARCHAR(30)    NULL,
    Ville               NVARCHAR(80)    NULL,
    Gouvernorat         NVARCHAR(40)    NULL,
    Specialite          NVARCHAR(100)   NULL,
    Actif               BIT             NOT NULL,
    DateChargement      DATETIME2(0)    NOT NULL CONSTRAINT DF_Dim_Fournisseur_DateChargement DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Dim_Fournisseur PRIMARY KEY (FournisseurKey),
    CONSTRAINT UQ_Dim_Fournisseur_FournisseurId UNIQUE (FournisseurId)
);
GO

-- Utilisateurs : vendeur d'une vente, auteur de la saisie d'un achat
CREATE TABLE dwh.Dim_Utilisateur (
    UtilisateurKey      INT             IDENTITY(1, 1) NOT NULL,
    UtilisateurId       BIGINT          NOT NULL,   -- utilisateurs.id
    Username            NVARCHAR(50)    NOT NULL,
    NomComplet          NVARCHAR(121)   NOT NULL,   -- prénom + nom
    Role                NVARCHAR(20)    NOT NULL,   -- ADMIN, EMPLOYE
    Actif               BIT             NOT NULL,
    DateChargement      DATETIME2(0)    NOT NULL CONSTRAINT DF_Dim_Utilisateur_DateChargement DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Dim_Utilisateur PRIMARY KEY (UtilisateurKey),
    CONSTRAINT UQ_Dim_Utilisateur_UtilisateurId UNIQUE (UtilisateurId)
);
GO

-- Modes de paiement des ventes
CREATE TABLE dwh.Dim_ModePaiement (
    ModePaiementKey     INT             IDENTITY(1, 1) NOT NULL,
    Code                NVARCHAR(20)    NOT NULL,   -- ESPECES, CARTE_BANCAIRE, CHEQUE, VIREMENT
    Libelle             NVARCHAR(50)    NOT NULL,   -- Espèces, Carte bancaire…
    CONSTRAINT PK_Dim_ModePaiement PRIMARY KEY (ModePaiementKey),
    CONSTRAINT UQ_Dim_ModePaiement_Code UNIQUE (Code)
);
GO

/* ------------------------------------------------------------------------------------------
   FAITS
   ------------------------------------------------------------------------------------------ */

-- Grain : une ligne de facture d'achat. Montant de ligne = quantité x prix unitaire (pas de TVA).
CREATE TABLE dwh.Fact_Achat (
    FactAchatKey        BIGINT          IDENTITY(1, 1) NOT NULL,
    DateKey             INT             NOT NULL,   -- date d'achat
    ProduitKey          INT             NOT NULL,
    FournisseurKey      INT             NOT NULL,
    UtilisateurKey      INT             NULL,       -- saisi par
    NumeroAchat         NVARCHAR(30)    NOT NULL,   -- dimension dégénérée : ACH-2026-00001
    AchatId             BIGINT          NOT NULL,   -- commandes_achat.id
    LigneAchatId        BIGINT          NOT NULL,   -- lignes_commande_achat.id
    Quantite            INT             NOT NULL,
    PrixUnitaire        DECIMAL(12, 3)  NOT NULL,
    MontantAchat        DECIMAL(14, 3)  NOT NULL,
    DateChargement      DATETIME2(0)    NOT NULL CONSTRAINT DF_Fact_Achat_DateChargement DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Fact_Achat PRIMARY KEY (FactAchatKey),
    CONSTRAINT UQ_Fact_Achat_LigneAchatId UNIQUE (LigneAchatId),
    CONSTRAINT FK_Fact_Achat_Dim_Date        FOREIGN KEY (DateKey)        REFERENCES dwh.Dim_Date (DateKey),
    CONSTRAINT FK_Fact_Achat_Dim_Produit     FOREIGN KEY (ProduitKey)     REFERENCES dwh.Dim_Produit (ProduitKey),
    CONSTRAINT FK_Fact_Achat_Dim_Fournisseur FOREIGN KEY (FournisseurKey) REFERENCES dwh.Dim_Fournisseur (FournisseurKey),
    CONSTRAINT FK_Fact_Achat_Dim_Utilisateur FOREIGN KEY (UtilisateurKey) REFERENCES dwh.Dim_Utilisateur (UtilisateurKey),
    CONSTRAINT CK_Fact_Achat_Quantite CHECK (Quantite > 0)
);
GO

CREATE INDEX IX_Fact_Achat_DateKey        ON dwh.Fact_Achat (DateKey);
CREATE INDEX IX_Fact_Achat_ProduitKey     ON dwh.Fact_Achat (ProduitKey);
CREATE INDEX IX_Fact_Achat_FournisseurKey ON dwh.Fact_Achat (FournisseurKey);
CREATE INDEX IX_Fact_Achat_UtilisateurKey ON dwh.Fact_Achat (UtilisateurKey);
GO

-- Grain : une ligne de facture de vente. Prix TTC saisi ; montant TTC = quantité x prix unitaire.
CREATE TABLE dwh.Fact_Vente (
    FactVenteKey        BIGINT          IDENTITY(1, 1) NOT NULL,
    DateKey             INT             NOT NULL,   -- date de vente
    ProduitKey          INT             NOT NULL,
    UtilisateurKey      INT             NULL,       -- vendeur
    ModePaiementKey     INT             NOT NULL,
    NumeroFacture       NVARCHAR(30)    NOT NULL,   -- dimension dégénérée : FAC-2026-00001
    VenteId             BIGINT          NOT NULL,   -- ventes.id
    LigneVenteId        BIGINT          NOT NULL,   -- lignes_vente.id
    Quantite            INT             NOT NULL,
    PrixUnitaire        DECIMAL(12, 3)  NOT NULL,   -- TTC
    TauxTVA             DECIMAL(5, 2)   NOT NULL,
    MontantHT           DECIMAL(14, 3)  NOT NULL,
    MontantTVA          DECIMAL(14, 3)  NOT NULL,
    MontantTTC          DECIMAL(14, 3)  NOT NULL,   -- montant de la vente
    DateChargement      DATETIME2(0)    NOT NULL CONSTRAINT DF_Fact_Vente_DateChargement DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Fact_Vente PRIMARY KEY (FactVenteKey),
    CONSTRAINT UQ_Fact_Vente_LigneVenteId UNIQUE (LigneVenteId),
    CONSTRAINT FK_Fact_Vente_Dim_Date         FOREIGN KEY (DateKey)         REFERENCES dwh.Dim_Date (DateKey),
    CONSTRAINT FK_Fact_Vente_Dim_Produit      FOREIGN KEY (ProduitKey)      REFERENCES dwh.Dim_Produit (ProduitKey),
    CONSTRAINT FK_Fact_Vente_Dim_Utilisateur  FOREIGN KEY (UtilisateurKey)  REFERENCES dwh.Dim_Utilisateur (UtilisateurKey),
    CONSTRAINT FK_Fact_Vente_Dim_ModePaiement FOREIGN KEY (ModePaiementKey) REFERENCES dwh.Dim_ModePaiement (ModePaiementKey),
    CONSTRAINT CK_Fact_Vente_Quantite CHECK (Quantite > 0)
);
GO

CREATE INDEX IX_Fact_Vente_DateKey         ON dwh.Fact_Vente (DateKey);
CREATE INDEX IX_Fact_Vente_ProduitKey      ON dwh.Fact_Vente (ProduitKey);
CREATE INDEX IX_Fact_Vente_UtilisateurKey  ON dwh.Fact_Vente (UtilisateurKey);
CREATE INDEX IX_Fact_Vente_ModePaiementKey ON dwh.Fact_Vente (ModePaiementKey);
GO
