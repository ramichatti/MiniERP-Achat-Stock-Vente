import { t } from './i18n/i18n';
import { ModePaiement, StatutStock, TypeCharge, TypeMouvement } from './models';

/** Libellé (traduit dans la langue de l'application) + classe CSS de badge. */
export interface Etiquette {
  label: string;
  cls: string;
}

export const STATUTS_STOCK: Record<StatutStock, Etiquette> = {
  DISPONIBLE: { label: t('Disponible'), cls: 'badge-success' },
  RUPTURE: { label: t('Rupture'), cls: 'badge-danger' },
};

export const TYPES_MOUVEMENT: Record<TypeMouvement, Etiquette> = {
  ENTREE_ACHAT: { label: t('Entrée achat'), cls: 'badge-success' },
  SORTIE_VENTE: { label: t('Sortie vente'), cls: 'badge-info' },
};

export const MODES_PAIEMENT: { valeur: ModePaiement; label: string; icone: string }[] = [
  { valeur: 'ESPECES', label: t('Espèces'), icone: 'bi-cash-coin' },
  { valeur: 'CARTE_BANCAIRE', label: t('Carte bancaire'), icone: 'bi-credit-card' },
  { valeur: 'CHEQUE', label: t('Chèque'), icone: 'bi-journal-check' },
  { valeur: 'VIREMENT', label: t('Virement'), icone: 'bi-bank' },
];

export function libelleModePaiement(mode: ModePaiement | null | undefined): string {
  return MODES_PAIEMENT.find((m) => m.valeur === mode)?.label ?? '—';
}

/** Charges saisies par l'administrateur (page Charges). */
export const TYPES_CHARGE: { valeur: TypeCharge; label: string; icone: string }[] = [
  { valeur: 'ELECTRICITE', label: t('Électricité'), icone: 'bi-lightning-charge' },
  { valeur: 'INTERNET', label: t('Internet'), icone: 'bi-wifi' },
  { valeur: 'EAU', label: t('Eau'), icone: 'bi-droplet' },
  { valeur: 'AUTRE', label: t('Autre'), icone: 'bi-three-dots' },
];

export const TAUX_TVA = [19, 13, 7, 0];

export const UNITES = ['Pièce', 'Lot', 'Paire', 'Set', 'm²', 'kg'];

/** Les 24 gouvernorats de Tunisie. */
export const GOUVERNORATS = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
  'Kasserine', 'Kébili', 'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul',
  'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];
