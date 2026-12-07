/**
 * Apparence choisie dans Administration > Paramètres de l'application > Apparence :
 * police du texte et style des icônes (contour ou plein), appliqués à toute l'interface.
 */

export type CodePolice = 'SEGOE' | 'INTER' | 'POPPINS' | 'ROBOTO' | 'NUNITO' | 'CAIRO';
export type StyleIcones = 'CONTOUR' | 'PLEIN';

export const POLICE_PAR_DEFAUT: CodePolice = 'SEGOE';
export const ICONES_PAR_DEFAUT: StyleIcones = 'CONTOUR';

/** Polices de secours (celles de styles.scss) : utilisées tant que la police choisie n'est pas chargée. */
const SECOURS = "'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif";

export interface Police {
  code: CodePolice;
  libelle: string;
  description: string;
  /** Nom de la police (font-family). */
  famille: string;
  /** Police Google Fonts à charger ; absent = police du système. */
  google?: string;
}

export const POLICES: Police[] = [
  { code: 'SEGOE', libelle: 'Segoe UI', description: 'Police du système, sobre et lisible', famille: 'Segoe UI' },
  { code: 'INTER', libelle: 'Inter', description: 'Moderne, idéale pour les chiffres', famille: 'Inter', google: 'Inter:wght@400;500;600;700' },
  { code: 'POPPINS', libelle: 'Poppins', description: 'Arrondie et géométrique', famille: 'Poppins', google: 'Poppins:wght@400;500;600;700' },
  { code: 'ROBOTO', libelle: 'Roboto', description: 'Classique et compacte', famille: 'Roboto', google: 'Roboto:wght@400;500;700' },
  { code: 'NUNITO', libelle: 'Nunito', description: 'Douce et chaleureuse', famille: 'Nunito', google: 'Nunito:wght@400;600;700' },
  { code: 'CAIRO', libelle: 'Cairo', description: 'Conçue aussi pour l’arabe', famille: 'Cairo', google: 'Cairo:wght@400;500;600;700' },
];

export function trouverPolice(code: string | null | undefined): Police {
  return POLICES.find((p) => p.code === code) ?? POLICES[0];
}

/** Pile CSS complète d'une police : « 'Inter', 'Segoe UI', … ». */
export function famillePolice(code: string | null | undefined): string {
  const p = trouverPolice(code);
  return p.code === 'SEGOE' ? SECOURS : `'${p.famille}', ${SECOURS}`;
}

/** Charge la police Google une seule fois (lien <link> dans <head>). */
export function chargerPolice(code: string | null | undefined): void {
  const p = trouverPolice(code);
  if (!p.google || typeof document === 'undefined') return;
  const id = `police-${p.code.toLowerCase()}`;
  if (document.getElementById(id)) return;
  const lien = document.createElement('link');
  lien.id = id;
  lien.rel = 'stylesheet';
  lien.href = `https://fonts.googleapis.com/css2?family=${p.google}&display=swap`;
  document.head.appendChild(lien);
}

/** Police de toute l'interface (variable --bc-font de styles.scss). */
export function appliquerPolice(code: string | null | undefined): void {
  chargerPolice(code);
  const racine = document.documentElement;
  if (trouverPolice(code).code === 'SEGOE') racine.style.removeProperty('--bc-font');
  else racine.style.setProperty('--bc-font', famillePolice(code));
}

/**
 * Icônes pleines : chaque icône Bootstrap Icons « bi-xxx » qui a une variante « bi-xxx-fill » prend le
 * dessin de cette variante quand un ancêtre porte la classe « icones-pleines » (sur <html> pour toute
 * l'application, ou sur un aperçu). « icones-contour » remet le contour à l'intérieur (aperçu).
 * Les règles sont déduites une fois de la feuille de style de Bootstrap Icons.
 */
let reglesConstruites = false;

export function preparerIcones(): void {
  if (reglesConstruites || typeof document === 'undefined') return;
  const dessins = new Map<string, string>();
  for (const feuille of Array.from(document.styleSheets)) {
    let regles: CSSRuleList;
    try {
      regles = feuille.cssRules;
    } catch {
      continue; // feuille d'un autre domaine (Google Fonts)
    }
    for (const r of Array.from(regles)) {
      if (!(r instanceof CSSStyleRule)) continue;
      const m = /^\.bi-([a-z0-9-]+)::?before$/.exec(r.selectorText.trim());
      if (m && r.style.content) dessins.set(m[1], r.style.content);
    }
  }
  if (!dessins.size) return; // feuille pas encore chargée : nouvel essai au prochain appel
  const css: string[] = [];
  dessins.forEach((contenu, nom) => {
    if (nom.endsWith('-fill')) return;
    const plein = dessins.get(`${nom}-fill`);
    if (!plein) return;
    css.push(`.icones-pleines .bi-${nom}::before{content:${plein}}`);
    css.push(`.icones-pleines .icones-contour .bi-${nom}::before{content:${contenu}}`);
  });
  const style = document.createElement('style');
  style.id = 'icones-pleines';
  style.textContent = css.join('\n');
  document.head.appendChild(style);
  reglesConstruites = true;
}

/** Style des icônes de toute l'interface. */
export function appliquerIcones(style: string | null | undefined): void {
  const plein = style === 'PLEIN';
  if (plein) preparerIcones();
  document.documentElement.classList.toggle('icones-pleines', plein);
}

/** Style de l'interface, pour toutes les pages (règles dans styles.scss). */
export type StyleDesign = 'CLASSIQUE' | 'MODERNE' | 'EPURE';
export const DESIGN_PAR_DEFAUT: StyleDesign = 'CLASSIQUE';

export interface ChoixDesign {
  code: StyleDesign;
  libelle: string;
  description: string;
}

export const DESIGNS: ChoixDesign[] = [
  { code: 'CLASSIQUE', libelle: 'Classique', description: 'Sobre et professionnel, style logiciel de gestion' },
  { code: 'MODERNE', libelle: 'Moderne', description: 'Coins arrondis, cartes flottantes, boutons en pilule' },
  { code: 'EPURE', libelle: 'Épuré', description: 'Angles nets, sans ombres, lignes fines et dense' },
];

/** Pose <html data-design="moderne | epure"> (rien pour Classique). */
export function appliquerDesign(design: string | null | undefined): void {
  const racine = document.documentElement;
  if (design === 'MODERNE' || design === 'EPURE') racine.setAttribute('data-design', design.toLowerCase());
  else racine.removeAttribute('data-design');
}
