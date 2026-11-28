// ============================================================
//  DarCraft - Modèles (miroir des DTO du backend Spring Boot)
// ============================================================

export type Role = 'ADMIN' | 'EMPLOYE';
export type ModePaiement = 'ESPECES' | 'CARTE_BANCAIRE' | 'CHEQUE' | 'VIREMENT';
export type StatutStock = 'DISPONIBLE' | 'ALERTE' | 'RUPTURE';
/** Le stock monte avec un achat (+) et descend avec une vente (−). */
export type TypeMouvement = 'ENTREE_ACHAT' | 'SORTIE_VENTE';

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
}

export interface Produit {
  id: number;
  reference: string;
  designation: string;
  description: string | null;
  categorieId: number;
  categorieNom: string;
  fournisseurId: number | null;
  fournisseurNom: string | null;
  origine: string | null;
  matiere: string | null;
  unite: string;
  prixAchatHT: number;
  prixVenteHT: number;
  tauxTva: number;
  prixVenteTTC: number;
  margeHT: number;
  tauxMarge: number;
  quantiteStock: number;
  stockMinimum: number;
  valeurStock: number;
  statutStock: StatutStock;
  actif: boolean;
  createdAt: string;
}

export interface ProduitRequest {
  reference: string | null;
  designation: string;
  description: string | null;
  categorieId: number | null;
  fournisseurId: number | null;
  origine: string | null;
  matiere: string | null;
  unite: string;
  prixAchatHT: number;
  prixVenteHT: number;
  tauxTva: number;
  stockMinimum: number;
  actif: boolean;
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
  produitDesignation: string;
  quantite: number;
  stockAvant: number;
  stockApres: number;
  referenceDocument: string | null;
  motif: string | null;
  utilisateur: string;
}

export interface StockResume {
  valeurStockAchat: number;
  valeurStockVente: number;
  totalArticles: number;
  nombreProduits: number;
  produitsEnAlerte: number;
  produitsEnRupture: number;
}

// ---------- Achats ----------
/** Ligne de facture d'achat : PU x quantité - réduction (montant en dinars sur toute la ligne). */
export interface LigneCommandeAchat {
  id: number;
  produitId: number;
  produitReference: string;
  produitDesignation: string;
  unite: string;
  quantite: number;
  prixUnitaire: number;
  reduction: number;
  montantLigne: number;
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
  totalRemise: number;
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
  lignes: { produitId: number; quantite: number; prixUnitaire: number; reduction: number }[];
}

// ---------- Ventes ----------
export interface LigneVente {
  id: number;
  produitId: number;
  reference: string;
  designation: string;
  quantite: number;
  /** Prix unitaire TTC (TVA incluse). */
  prixUnitaire: number;
  /** Réduction en dinars sur le total de la ligne. */
  reduction: number;
  montantRemise: number;
  /** Montant de ligne = prix unitaire x quantité - réduction. */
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
  totalRemise: number;
  totalTVA: number;
  timbreFiscal: number;
  totalTTC: number;
  notes: string | null;
  nombreArticles: number;
  nombreLignes: number;
  lignes: LigneVente[];
}

export interface VenteRequest {
  modePaiement: ModePaiement;
  notes: string | null;
  lignes: { produitId: number; quantite: number; prixUnitaire: number; reduction: number }[];
}

// ---------- Paramètres de l'application (Administration) ----------
export interface ApplicationConfig {
  nom: string;
  slogan: string | null;
  logoPersonnalise: boolean;
  version: number;
}

// ---------- Tableau de bord & paramètres ----------
export interface Serie {
  label: string;
  valeur: number;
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
  nombreAchatsMois: number;
  achatsJour: number;
  valeurStock: number;
  produitsActifs: number;
  produitsEnAlerte: number;
  produitsEnRupture: number;
  fournisseursActifs: number;
  /** Pièces entrées (achats) et sorties (ventes) depuis le début du mois. */
  entreesMois: number;
  sortiesMois: number;
  ventes30Jours: Serie[];
  ventesParCategorie: Serie[];
  topProduits: TopProduit[];
  dernieresVentes: Vente[];
  alertesStock: Produit[];
  derniersAchats: CommandeAchat[];
  derniersMouvements: MouvementStock[];
}

export interface Societe {
  nom: string;
  slogan: string;
  adresse: string;
  ville: string;
  telephone: string;
  email: string;
  matriculeFiscal: string;
  registreCommerce: string;
}

export interface Parametres {
  societe: Societe;
  timbreFiscal: number;
}
