import { isDevMode } from '@angular/core';
import { AR } from './ar';
import { EN } from './en';

/**
 * Traduction FR / EN / AR de l'application (mise en page identique, textes arabes de droite à gauche).
 *
 * Le texte français sert de clé (comme gettext) : le français s'affiche tel quel,
 * l'anglais vient du dictionnaire EN. Un texte absent du dictionnaire reste en français.
 * La langue est choisie au chargement de la page : en changer recharge l'application,
 * ce qui met aussi à jour les dates, les nombres et les montants.
 *
 *   t('Nouvelle vente')                         → « New sale » en anglais
 *   t('{n} article(s)', { n: 3 })               → « 3 item(s) »
 *   {{ 'Nouvelle vente' | t }} dans un template
 */
export type Langue = 'fr' | 'en' | 'ar';

const CLE_STOCKAGE = 'darcraft.langue';

function lireLangue(): Langue {
  try {
    const valeur = localStorage.getItem(CLE_STOCKAGE);
    if (valeur === 'fr' || valeur === 'en' || valeur === 'ar') return valeur;
  } catch {
    /* stockage indisponible : langue par défaut */
  }
  return 'fr';
}

/** Langue de la session (fixe jusqu'au prochain rechargement). */
export const LANGUE: Langue = lireLangue();

/** Locale Angular / Intl correspondant à la langue (dates, nombres, montants). */
export const LOCALE = LANGUE === 'en' ? 'en-GB' : LANGUE === 'ar' ? 'ar-TN' : 'fr-FR';



export const LANGUES: { code: Langue; libelle: string; court: string }[] = [
  { code: 'fr', libelle: 'Français', court: 'FR' },
  { code: 'en', libelle: 'English', court: 'EN' },
  { code: 'ar', libelle: 'العربية', court: 'AR' },
];

if (typeof document !== 'undefined') {
  document.documentElement.lang = LANGUE;
  // Même mise en page dans toutes les langues (menu à gauche) : seuls les textes arabes s'écrivent de droite à gauche
  document.documentElement.dir = 'ltr';
}

const manquants = new Set<string>();
let anglais: Set<string> | null = null;

/** Textes déjà en anglais (titre traduit par l'appelant puis repassé dans t). */
function valeursAnglaises(): Set<string> {
  return (anglais ??= new Set(Object.values(EN)));
}

/** Traduit un texte français dans la langue courante et remplace les paramètres {nom}. */
export function t(texte: string, params?: Record<string, unknown>): string {
  let resultat = texte;
  if (LANGUE !== 'fr') {
    const dictionnaire = LANGUE === 'ar' ? AR : EN;
    const traduction = dictionnaire[texte];
    if (traduction !== undefined) {
      resultat = traduction;
    } else if (isDevMode() && !manquants.has(texte) && (LANGUE === 'ar' || !valeursAnglaises().has(texte))) {
      manquants.add(texte);
      console.warn(`[i18n] Traduction ${LANGUE} manquante :`, texte);
      (globalThis as Record<string, unknown>)['__i18nManquants'] = [...manquants];
    }
  }
  if (params) {
    resultat = resultat.replace(/\{(\w+)\}/g, (brut, cle: string) =>
      params[cle] !== undefined && params[cle] !== null ? String(params[cle]) : brut,
    );
  }
  return resultat;
}

/** Enregistre la langue choisie et recharge l'application dans cette langue. */
export function changerLangue(langue: Langue): void {
  if (langue === LANGUE) return;
  try {
    localStorage.setItem(CLE_STOCKAGE, langue);
  } catch {
    /* ignoré */
  }
  location.reload();
}
