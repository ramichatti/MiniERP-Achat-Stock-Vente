import { ModePaiement, StatutCommandeAchat, StatutStock, TypeMouvement } from './models';

/** Libellé + classe CSS de badge. */
export interface Etiquette {
  label: string;
  cls: string;
}

export const STATUTS_ACHAT: Record<StatutCommandeAchat, Etiquette> = {
  BROUILLON: { label: 'Brouillon', cls: 'badge-neutral' },
  VALIDEE: { label: 'Validée', cls: 'badge-info' },
  RECEPTIONNEE: { label: 'Réceptionnée', cls: 'badge-success' },
  ANNULEE: { label: 'Annulée', cls: 'badge-danger' },
};

export const STATUTS_STOCK: Record<StatutStock, Etiquette> = {
  DISPONIBLE: { label: 'Disponible', cls: 'badge-success' },
  ALERTE: { label: 'Stock faible', cls: 'badge-warning' },
  RUPTURE: { label: 'Rupture', cls: 'badge-danger' },
};

export const TYPES_MOUVEMENT: Record<TypeMouvement, Etiquette> = {
  STOCK_INITIAL: { label: 'Stock initial', cls: 'badge-neutral' },
  ENTREE_ACHAT: { label: 'Réception achat', cls: 'badge-success' },
  SORTIE_VENTE: { label: 'Sortie vente', cls: 'badge-info' },
  RETOUR_VENTE: { label: 'Retour en stock', cls: 'badge-accent' },
  AJUSTEMENT_POSITIF: { label: 'Ajustement +', cls: 'badge-warning' },
  AJUSTEMENT_NEGATIF: { label: 'Ajustement −', cls: 'badge-danger' },
};

export const MODES_PAIEMENT: { valeur: ModePaiement; label: string; icone: string }[] = [
  { valeur: 'ESPECES', label: 'Espèces', icone: 'bi-cash-coin' },
  { valeur: 'CARTE_BANCAIRE', label: 'Carte bancaire', icone: 'bi-credit-card' },
  { valeur: 'CHEQUE', label: 'Chèque', icone: 'bi-journal-check' },
  { valeur: 'VIREMENT', label: 'Virement', icone: 'bi-bank' },
];

export function libelleModePaiement(mode: ModePaiement | null | undefined): string {
  return MODES_PAIEMENT.find((m) => m.valeur === mode)?.label ?? '—';
}

export const TAUX_TVA = [19, 13, 7, 0];

export const UNITES = ['Pièce', 'Lot', 'Paire', 'Set', 'm²', 'kg'];

/** Les 24 gouvernorats de Tunisie. */
export const GOUVERNORATS = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
  'Kasserine', 'Kébili', 'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul',
  'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];
