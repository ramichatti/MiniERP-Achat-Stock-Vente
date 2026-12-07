// ============================================================
//  DarCraft - Modèles (miroir des DTO du backend Spring Boot)
// ============================================================

export type Role = 'ADMIN' | 'EMPLOYE';
export type ModePaiement = 'ESPECES' | 'CARTE_BANCAIRE' | 'CHEQUE' | 'VIREMENT';
/** Deux états : disponible (stock > 0) ou rupture (stock à 0). */
export type StatutStock = 'DISPONIBLE' | 'RUPTURE';
/** Le stock monte avec un achat (+) et descend avec une vente (−). */
export type TypeMouvement = 'ENTREE_ACHAT' | 'SORTIE_VENTE' | 'SORTIE_CASSE';

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string>;
}

// ---------- Utilisateurs & authentification ----------
export interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  nomComplet: string;
  username: string;
  email: string;
  telephone: string | null;
  role: Role;
  actif: boolean;
  derniereConnexion: string | null;
  createdAt: string;
  /** Taux de commission (%) : salaire = (prix de vente − prix vendeur) × taux. */
  tauxCommission: number;
  /** Version de la photo de profil (null = avatar par défaut). */
  photoVersion: number | null;
}

export interface UtilisateurRequest {
  nom: string;
  prenom: string;
  username: string;
  email: string;
  telephone: string | null;
  role: Role;
  password: string | null;
  actif: boolean;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  utilisateur: Utilisateur;
}

// ---------- Fournisseurs ----------
export interface Fournisseur {
  id: number;
  code: string;
  raisonSociale: string;
  matriculeFiscal: string | null;
  contact: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  ville: string | null;
  gouvernorat: string | null;
  specialite: string | null;
  notes: string | null;
  actif: boolean;
  createdAt: string;
}

export type FournisseurRequest = Omit<Fournisseur, 'id' | 'code' | 'createdAt'>;

// ---------- Catalogue ----------
export interface Categorie {
  id: number;
  nom: string;
  description: string | null;
  nombreProduits: number;
  /** Date d'ajout dans le système. */
  createdAt: string;
  sousCategories: SousCategorie[];
}

export interface SousCategorie {
  id: number;
  nom: string;
  description: string | null;
  categorieId: number;
  categorieNom: string;
  nombreProduits: number;
  createdAt: string;
}

export interface Produit {
  id: number;
  reference: string;
  /** NOM-DESIGN-FOURNISSEUR abrégés (calculé par le serveur). */
  sku: string;
  /** Code-barres EAN-13 (unique). */
  codeBarres: string | null;
  designation: string;
  description: string | null;
  categorieId: number;
  categorieNom: string;
  sousCategorieId: number | null;
  sousCategorieNom: string | null;
  fournisseurId: number | null;
  fournisseurNom: string | null;
  couleur: string | null;
  design: string | null;
  prixAchatHT: number;
  prixVenteHT: number;
  tauxTva: number;
  prixVenteTTC: number;
  margeHT: number;
  tauxMarge: number;
  quantiteStock: number;
  /** Seuil de quantité saisi dans la fiche article. */
  seuilQuantite: number;
  valeurStock: number;
  statutStock: StatutStock;
  actif: boolean;
  createdAt: string;
  /** Alertes de stock : date de la dernière écriture de stock (passage sous le seuil). */
  dateAlerte?: string | null;
}

/** Fiche article : nom, catégorie, description, couleur, design (les autres champs restent inchangés). */
export interface ProduitRequest {
  reference: string | null;
  /** Nom de l'article. */
  designation: string;
  description: string | null;
  categorieId: number | null;
  /** Sous-catégorie (facultative) de la catégorie choisie. */
  sousCategorieId: number | null;
  /** Fournisseur de l'article (null : inchangé ; renseigné sinon par le premier achat). */
  fournisseurId: number | null;
  couleur: string | null;
  design: string | null;
  seuilQuantite: number;
  /** Code-barres EAN-13 ; null : code interne attribué automatiquement. */
  codeBarres: string | null;
}

// ---------- Stock ----------
export interface MouvementStock {
  id: number;
  dateMouvement: string;
  type: TypeMouvement;
  typeLibelle: string;
  sens: number;
  produitId: number;
  produitReference: string;
  produitSku: string;
  produitDesignation: string;
  quantite: number;
  stockAvant: number;
  stockApres: number;
  referenceDocument: string | null;
  motif: string | null;
  utilisateur: string;
  utilisateurId: number | null;
  utilisateurPhotoVersion: number | null;
}

/** Article cassé en magasin : la quantité sort du stock (écriture « Sortie casse »). */
export interface CasseRequest {
  produitId: number;
  quantite: number;
  motif: string;
}

export interface StockResume {
  valeurStockAchat: number;
  valeurStockVente: number;
  totalArticles: number;
  nombreProduits: number;
  produitsEnRupture: number;
}

// ---------- Achats ----------
/** Ligne de facture d'achat : montant de ligne = PU x quantité. */
export interface LigneCommandeAchat {
  id: number;
  produitId: number;
  produitReference: string;
  /** SKU de l'article. */
  produitSku: string;
  produitDesignation: string;
  quantite: number;
  prixUnitaire: number;
  montantLigne: number;
  /** Prix de vente TTC saisi à l'achat (null si non saisi). */
  prixVente: number | null;
}

/** Facture d'achat fournisseur : réceptionnée (entrée en stock) dès l'enregistrement. */
export interface CommandeAchat {
  id: number;
  numero: string;
  fournisseurId: number;
  fournisseurCode: string;
  fournisseurNom: string;
  fournisseurMatricule: string | null;
  fournisseurAdresse: string | null;
  fournisseurTelephone: string | null;
  dateAchat: string;
  dateReception: string | null;
  montantTotal: number;
  notes: string | null;
  creePar: string | null;
  nombreLignes: number;
  nombreArticles: number;
  createdAt: string;
  lignes: LigneCommandeAchat[];
}

export interface CommandeAchatRequest {
  fournisseurId: number;
  dateAchat: string | null;
  notes: string | null;
  lignes: { produitId: number; quantite: number; prixUnitaire: number; prixVente: number | null }[];
}

// ---------- Ventes ----------
export interface LigneVente {
  id: number;
  produitId: number;
  reference: string;
  /** SKU de l'article (calculé côté serveur). */
  sku: string;
  designation: string;
  quantite: number;
  /** Prix unitaire TTC (TVA incluse), saisi à la vente. */
  prixUnitaire: number;
  /** Montant de ligne = prix unitaire x quantité. */
  montantLigne: number;
  tauxTva: number;
  montantHT: number;
  montantTVA: number;
}

/** Vente au comptoir : toujours validée (pas de statut). */
export interface Vente {
  id: number;
  numero: string;
  dateVente: string;
  modePaiement: ModePaiement;
  vendeur: string | null;
  totalHT: number;
  totalTVA: number;
  timbreFiscal: number;
  totalTTC: number;
  notes: string | null;
  nombreArticles: number;
  nombreLignes: number;
  lignes: LigneVente[];
  vendeurId: number | null;
  vendeurPhotoVersion: number | null;
}

export interface VenteRequest {
  modePaiement: ModePaiement;
  notes: string | null;
  lignes: { produitId: number; quantite: number; prixUnitaire: number }[];
}

// ---------- Paramètres de l'application (Administration) ----------
/** Position des menus : HAUT (barre en haut) ou GAUCHE (barre latérale, par défaut). */
export type Navigation = 'HAUT' | 'GAUCHE';

export interface ApplicationConfig {
  nom: string;
  /** Description de la boutique (champ « slogan » côté serveur). */
  slogan: string | null;
  logoPersonnalise: boolean;
  version: number;
  /** Devise d'affichage des montants (code ISO, TND par défaut). */
  devise: string;
  /** Couleur principale de l'interface (#RRGGBB, bleu #0f6cbd par défaut). */
  couleur: string;
  /** Position des menus pour tous les utilisateurs (barre latérale par défaut). */
  navigation: Navigation;
  /** Police du texte (SEGOE par défaut). */
  police: string;
  /** Style des icônes : CONTOUR (par défaut) ou PLEIN. */
  icones: string;
  /** Style de l'interface : CLASSIQUE (par défaut), MODERNE ou EPURE. */
  design: string;
  /** Modules désactivés (ACHATS, VENTES, STOCK, POWERBI, CHARGES). */
  modulesInactifs: string[];
}

/** Compte d'envoi des emails (code « mot de passe oublié ») : le mot de passe n'est jamais renvoyé. */
/** Alertes par email à l'administrateur (casse déclarée, article à commander). */
export interface AlertesAdmin {
  destinataires: string;
  destinatairesEffectifs: string[];
  casse: boolean;
  aCommander: boolean;
  emailConfigure: boolean;
}

export interface EmailEnvoi {
  adresse: string;
  motDePasseDefini: boolean;
  configure: boolean;
}

export interface ApplicationRequest {
  nom: string;
  slogan: string | null;
  matriculeFiscal: string | null;
  email: string | null;
  telephone: string | null;
  devise: string;
  couleur: string;
  navigation: Navigation;
  police: string;
  icones: string;
  design: string;
}

// ---------- Tableau de bord & paramètres ----------
export interface Serie {
  label: string;
  valeur: number;
}

/** Ventes d'un employé sur une période (utilisateurId / nom null : vente sans vendeur). */
export interface VenteEmploye {
  utilisateurId: number | null;
  nom: string | null;
  role: Role | null;
  nombreVentes: number;
  montant: number;
  photoVersion: number | null;
}

export interface TopProduit {
  produitId: number;
  reference: string;
  designation: string;
  quantite: number;
  montant: number;
}

export interface Dashboard {
  chiffreAffairesJour: number;
  chiffreAffairesMois: number;
  chiffreAffairesMoisPrecedent: number;
  ventesJour: number;
  ventesMois: number;
  panierMoyen: number;
  achatsMois: number;
  achatsMoisPrecedent: number;
  nombreAchatsMois: number;
  achatsJour: number;
  valeurStock: number;
  produitsActifs: number;
  produitsEnRupture: number;
  fournisseursActifs: number;
  /** Pièces entrées (achats) et sorties (ventes) depuis le début du mois. */
  entreesMois: number;
  sortiesMois: number;
  /** Totaux du bilan : gain net = ventes - achats. */
  ventesAnnee: number;
  achatsAnnee: number;
  ventesTotal: number;
  achatsTotal: number;
  ventes30Jours: Serie[];
  achats30Jours: Serie[];
  ventesParCategorie: Serie[];
  topProduits: TopProduit[];
  dernieresVentes: Vente[];
  alertesStock: Produit[];
  derniersAchats: CommandeAchat[];
  derniersMouvements: MouvementStock[];
  /** Ventes par employé : mois en cours et année en cours. */
  ventesParEmployeMois: VenteEmploye[];
  ventesParEmployeAnnee: VenteEmploye[];
}

/** Coordonnées de la boutique imprimées sur les factures (Paramètres de l'application). */
export interface Societe {
  nom: string;
  description: string | null;
  matriculeFiscal: string | null;
  email: string | null;
  telephone: string | null;
}

export interface Parametres {
  societe: Societe;
  timbreFiscal: number;
}

// ------------------------------------------------------------------ Charges
/** Charges saisies par l'administrateur (les salaires sont calculés à partir des ventes). */
export type TypeCharge = 'ELECTRICITE' | 'INTERNET' | 'EAU' | 'AUTRE';

export interface Charge {
  id: number;
  type: TypeCharge;
  typeLibelle: string;
  libelle: string | null;
  montant: number;
  dateCharge: string;
  creePar: string | null;
  creeParId: number | null;
  creeParPhotoVersion: number | null;
}

export interface ChargeRequest {
  type: TypeCharge;
  libelle: string | null;
  montant: number;
  dateCharge: string;
}

/** Salaire du mois : (prix de vente − prix vendeur) × taux, ligne par ligne (jamais négatif). */
export interface Salaire {
  utilisateurId: number;
  nomComplet: string;
  role: Role;
  tauxCommission: number;
  nombreVentes: number;
  quantite: number;
  montantVentes: number;
  montantPrixVendeur: number;
  surplus: number;
  salaire: number;
  /** Commission et montant visibles par l'employé dans sa barre du haut (Paramètres). */
  afficherCommission: boolean;
  photoVersion: number | null;
}

export interface ChargesMois {
  /** AAAA-MM */
  mois: string;
  ventes: number;
  achats: number;
  salaires: Salaire[];
  charges: Charge[];
  totalSalaires: number;
  totalCharges: number;
  total: number;
  /** Ventes − achats − salaires − charges. */
  resultat: number;
}

/** Tableau de bord Power BI du menu « Power BI » (Administration > Gestion Power BI). */
export interface RapportPowerBi {
  id: number;
  nom: string;
  description: string | null;
  /** Lien Power BI Service (« Publier sur le web » ou lien d'intégration). */
  lien: string;
  actif: boolean;
  createdAt: string;
}

export interface RapportPowerBiRequest {
  nom: string;
  description: string | null;
  lien: string;
  actif?: boolean;
}

// ---------------------------------------------------------------- Réclamations
export type StatutReclamation = 'OUVERTE' | 'EN_COURS' | 'RESOLUE' | 'REJETEE';
export type CategorieReclamation = 'STOCK' | 'VENTE' | 'MATERIEL' | 'PAIE' | 'HORAIRES' | 'AUTRE';
export type PrioriteReclamation = 'BASSE' | 'NORMALE' | 'HAUTE' | 'URGENTE';

export interface Reclamation {
  id: number;
  numero: string;
  objet: string;
  description: string;
  categorie: CategorieReclamation;
  priorite: PrioriteReclamation;
  statut: StatutReclamation;
  auteurId: number;
  auteur: string;
  auteurPhotoVersion: number | null;
  traitePar: string | null;
  reponse: string | null;
  createdAt: string;
  datePriseEnCharge: string | null;
  dateCloture: string | null;
}

export interface ReclamationRequest {
  objet: string;
  description: string;
  categorie: CategorieReclamation;
  priorite: PrioriteReclamation;
}

export interface CompteursReclamations {
  ouvertes: number;
  enCours: number;
  resolues: number;
  rejetees: number;
}
