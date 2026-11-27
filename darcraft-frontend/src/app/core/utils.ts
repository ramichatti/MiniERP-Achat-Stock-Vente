import { HttpParams } from '@angular/common/http';

/** Construit des HttpParams en ignorant les valeurs nulles / vides. */
export function toParams(valeurs: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [cle, valeur] of Object.entries(valeurs)) {
    if (valeur !== null && valeur !== undefined && valeur !== '') {
      params = params.set(cle, String(valeur));
    }
  }
  return params;
}

/** Arrondi au millime (3 décimales) - même règle que le backend (HALF_UP). */
export function arrondi3(valeur: number): number {
  return Math.round((valeur + Number.EPSILON) * 1000) / 1000;
}

/**
 * Calcul d'une ligne (identique au backend).
 * Utilisé pour les lignes d'achat (prix HT + TVA) : HT = (PU - reduction) x quantité (reduction = 0 en achat).
 * Exemple : PU 25, réduction 5, quantité 1 → montant HT 20.
 */
export function calculerLigne(prixUnitaireHT: number, quantite: number, reduction: number, tauxTva: number) {
  const brut = arrondi3(prixUnitaireHT * quantite);
  const net = Math.max(prixUnitaireHT - (reduction || 0), 0);
  const ht = arrondi3(net * quantite);
  const tva = arrondi3((ht * tauxTva) / 100);
  return { brut, puNet: arrondi3(net), remise: arrondi3(brut - ht), ht, tva, ttc: arrondi3(ht + tva) };
}

/**
 * Ligne de vente (prix TTC) : montant de ligne = prix unitaire x quantité - réduction.
 * La réduction porte sur le total de la ligne. Exemple : 3 x 25 = 75, réduction 5 → 70.
 */
export function calculerLigneVente(prixUnitaire: number, quantite: number, reduction: number) {
  const brut = arrondi3(prixUnitaire * quantite);
  const montant = arrondi3(Math.max(brut - (reduction || 0), 0));
  return { brut, remise: arrondi3(brut - montant), montant };
}

/** Exécute fn après un délai d'inactivité (recherche à la frappe). */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, delai = 350): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delai);
  };
}

/** Initiales d'un nom (avatar). */
export function initiales(nom: string | null | undefined): string {
  if (!nom) return '?';
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Date du jour au format ISO (yyyy-MM-dd) en heure locale. */
export function aujourdhuiIso(decalageJours = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + decalageJours);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const jj = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${jj}`;
}

// ------------------------------------------------------------------
//  Montant en toutes lettres (mention obligatoire sur les factures)
// ------------------------------------------------------------------
const UNITES = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
];
const DIZAINES = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

function moinsDeCent(n: number): string {
  if (n < 17) return UNITES[n]!;
  if (n < 20) return 'dix-' + UNITES[n - 10];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7 || d === 9) {
    const reste = n - (d === 7 ? 60 : 80);
    if (d === 7 && reste === 11) return 'soixante et onze';
    return DIZAINES[d] + '-' + moinsDeCent(reste);
  }
  if (u === 0) return d === 8 ? 'quatre-vingts' : DIZAINES[d]!;
  if (u === 1 && d !== 8) return DIZAINES[d] + ' et un';
  return DIZAINES[d] + '-' + UNITES[u];
}

function moinsDeMille(n: number): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  let s = '';
  if (c > 0) s = c === 1 ? 'cent' : UNITES[c] + ' cent' + (r === 0 ? 's' : '');
  if (r > 0) s += (s ? ' ' : '') + moinsDeCent(r);
  return s;
}

export function nombreEnLettres(valeur: number): string {
  let n = Math.floor(Math.abs(valeur));
  if (n === 0) return 'zéro';
  const parties: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  n %= 1_000_000;
  const milliers = Math.floor(n / 1000);
  const reste = n % 1000;
  if (millions) parties.push(moinsDeMille(millions) + (millions > 1 ? ' millions' : ' million'));
  if (milliers) parties.push(milliers === 1 ? 'mille' : moinsDeMille(milliers).replace(/(cent|vingt)s$/, '$1') + ' mille');
  if (reste) parties.push(moinsDeMille(reste));
  return parties.join(' ');
}

/** Ex. 1234.5 → « Mille deux cent trente-quatre dinars et cinq cents millimes ». */
export function montantEnLettres(montant: number): string {
  const totalMillimes = Math.round(Math.abs(montant) * 1000);
  const dinars = Math.floor(totalMillimes / 1000);
  const millimes = totalMillimes % 1000;
  let texte = `${nombreEnLettres(dinars)} dinar${dinars > 1 ? 's' : ''}`;
  if (millimes > 0) texte += ` et ${nombreEnLettres(millimes)} millime${millimes > 1 ? 's' : ''}`;
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
