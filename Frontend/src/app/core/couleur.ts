/**
 * Couleur principale de l'interface (bleu #0f6cbd par défaut), choisie dans Administration >
 * Paramètres de l'application. Toute la palette (survol, fonds clairs, bandeau) en est déduite
 * et posée en variables CSS sur <html> : boutons, liens, menus, bandeaux et graphiques suivent.
 */
export const COULEUR_PAR_DEFAUT = '#0f6cbd';

export interface CouleurTheme {
  code: string;
  libelle: string;
}

/** Couleurs proposées (toutes lisibles avec un texte blanc). */
export const COULEURS: CouleurTheme[] = [
  { code: '#0f6cbd', libelle: 'Bleu' },
  { code: '#00777f', libelle: 'Sarcelle' },
  { code: '#1d4e89', libelle: 'Bleu nuit' },
  { code: '#4f52b2', libelle: 'Indigo' },
  { code: '#6b3fa0', libelle: 'Violet' },
  { code: '#107c10', libelle: 'Vert' },
  { code: '#b7472a', libelle: 'Terre cuite' },
  { code: '#a4262c', libelle: 'Bordeaux' },
  { code: '#3b3a39', libelle: 'Graphite' },
];

/** Variables CSS de la couleur principale (valeurs par défaut dans styles.scss). */
type Palette = Record<
  | '--bc-accent'
  | '--bc-accent-hover'
  | '--bc-accent-pressed'
  | '--bc-accent-light'
  | '--bc-accent-soft'
  | '--bc-select'
  | '--bc-accent-deep'
  | '--bc-accent-dark'
  | '--bc-accent-bright',
  string
>;

/** Bleu par défaut : valeurs exactes de styles.scss (mêmes calculs que palette()). */
const PALETTE_DEFAUT: Palette = {
  '--bc-accent': '#0f6cbd',
  '--bc-accent-hover': '#0c5392',
  '--bc-accent-pressed': '#0a4579',
  '--bc-accent-light': '#e2edf7',
  '--bc-accent-soft': '#f1f6fb',
  '--bc-select': '#ddeaf6',
  '--bc-accent-deep': '#08365f',
  '--bc-accent-dark': '#0c5392',
  '--bc-accent-bright': '#277bc4',
};

type Rgb = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/;

/** « #0F6CBD » → « #0f6cbd » ; valeur absente ou invalide → couleur par défaut. */
export function normaliserCouleur(code: string | null | undefined): string {
  const c = (code ?? '').trim().toLowerCase();
  return HEX.test(c) ? c : COULEUR_PAR_DEFAUT;
}

function versRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function versHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

/** Mélange : part = proportion de la seconde couleur (0 à 1). */
function melanger(a: Rgb, b: Rgb, part: number): string {
  return versHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * part) as Rgb);
}

/** Palette complète déduite d'une couleur (valeurs de styles.scss pour la couleur par défaut). */
export function palette(code: string | null | undefined): Palette {
  const hex = normaliserCouleur(code);
  if (hex === COULEUR_PAR_DEFAUT) return PALETTE_DEFAUT;
  const c = versRgb(hex);
  const noir: Rgb = [0, 0, 0];
  const blanc: Rgb = [255, 255, 255];
  return {
    '--bc-accent': hex,
    '--bc-accent-hover': melanger(c, noir, 0.23),
    '--bc-accent-pressed': melanger(c, noir, 0.36),
    '--bc-accent-light': melanger(c, blanc, 0.88),
    '--bc-accent-soft': melanger(c, blanc, 0.94),
    '--bc-select': melanger(c, blanc, 0.86),
    // Dégradé du bandeau de l'Accueil : du plus foncé au plus clair
    '--bc-accent-deep': melanger(c, noir, 0.5),
    '--bc-accent-dark': melanger(c, noir, 0.23),
    '--bc-accent-bright': melanger(c, blanc, 0.1),
  };
}

/** Contraste (WCAG) entre la couleur et le blanc : 4,5 minimum pour un texte lisible sur les boutons. */
export function contrasteAvecBlanc(code: string): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = versRgb(normaliserCouleur(code));
  const l = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (l + 0.05);
}

export const CONTRASTE_MINIMUM = 4.5;

/** Applique la couleur à toute l'interface (variables CSS sur <html>). */
export function appliquerCouleur(code: string | null | undefined): void {
  const racine = document.documentElement.style;
  const hex = normaliserCouleur(code);
  for (const [nom, valeur] of Object.entries(palette(hex))) {
    // Couleur par défaut : on retire les surcharges, styles.scss s'applique
    if (hex === COULEUR_PAR_DEFAUT) racine.removeProperty(nom);
    else racine.setProperty(nom, valeur);
  }
  // Barre d'adresse du navigateur sur mobile (et onglet sur certains navigateurs) à la couleur de l'application
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', hex);
}

/** Couleur principale actuelle (graphiques Chart.js, qui ne lisent pas les variables CSS). */
export function couleurCourante(nom: keyof Palette = '--bc-accent'): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || PALETTE_DEFAUT[nom];
}
