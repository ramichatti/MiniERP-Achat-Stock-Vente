import { LOCALE } from './i18n/i18n';

/** Devise d'affichage des montants, choisie par l'administrateur (Paramètres de l'application). */
export interface Devise {
  /** Code ISO 4217 (TND, EUR…). */
  code: string;
  /** Nom en français (clé de traduction). */
  libelle: string;
  /** Symbole écrit après le montant : 1 234,500 DT. */
  symbole: string;
  /** Décimales affichées : 3 pour le dinar (millimes), 2 pour les autres. */
  decimales: number;
}

export const DEVISE_PAR_DEFAUT = 'TND';

export const DEVISES: Devise[] = [
  { code: 'TND', libelle: 'Dinar tunisien', symbole: 'DT', decimales: 3 },
  { code: 'EUR', libelle: 'Euro', symbole: '€', decimales: 2 },
  { code: 'USD', libelle: 'Dollar américain', symbole: '$', decimales: 2 },
  { code: 'GBP', libelle: 'Livre sterling', symbole: '£', decimales: 2 },
  { code: 'MAD', libelle: 'Dirham marocain', symbole: 'DH', decimales: 2 },
  { code: 'DZD', libelle: 'Dinar algérien', symbole: 'DA', decimales: 2 },
];

/** Devise d'un code ; un code inconnu ou absent donne le dinar tunisien. */
export function trouverDevise(code: string | null | undefined): Devise {
  return DEVISES.find((d) => d.code === code) ?? DEVISES[0];
}

let courante = DEVISES[0];
let format = creerFormat(courante);

function creerFormat(d: Devise): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: d.decimales, maximumFractionDigits: d.decimales });
}

/**
 * Fixe la devise de la session (au démarrage, d'après les paramètres de l'application).
 * Un changement en cours de session recharge la page (comme la langue) : voir ApplicationComponent.
 */
export function definirDevise(code: string | null | undefined): void {
  courante = trouverDevise(code);
  format = creerFormat(courante);
}

export function deviseCourante(): Devise {
  return courante;
}

/** Montant dans la devise courante : « 1 234,500 DT » (ou sans le symbole). */
export function montant(valeur: number | null | undefined, symbole = true): string {
  const texte = format.format(Number(valeur ?? 0));
  return symbole ? `${texte} ${courante.symbole}` : texte;
}
