import { signal } from '@angular/core';

/**
 * Mode d'affichage clair / sombre, choisi dans le menu du profil (sous la langue).
 *
 * Le choix est gardé dans le navigateur et posé sur <html data-theme="sombre"> :
 * styles.scss redéfinit alors les variables de couleur (fonds, textes, bordures, états)
 * et éclaircit la couleur de l'application pour qu'elle reste lisible sur fond sombre.
 */
export type Theme = 'clair' | 'sombre';

const CLE_STOCKAGE = 'darcraft.theme';

function lireTheme(): Theme {
  try {
    const valeur = localStorage.getItem(CLE_STOCKAGE);
    if (valeur === 'clair' || valeur === 'sombre') return valeur;
  } catch {
    /* stockage indisponible : mode clair */
  }
  return 'clair';
}

/** Mode courant (les graphiques se redessinent quand il change). */
export const THEME = signal<Theme>(lireTheme());

/** Pose le mode sur <html> ; appelé au démarrage, avant l'affichage de l'application. */
export function appliquerTheme(theme: Theme = THEME()): void {
  const racine = document.documentElement;
  if (theme === 'sombre') racine.setAttribute('data-theme', 'sombre');
  else racine.removeAttribute('data-theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'sombre' ? '#201f1e' : '#ffffff');
}

/** Enregistre le mode choisi et l'applique tout de suite (sans recharger la page). */
export function changerTheme(theme: Theme): void {
  if (theme === THEME()) return;
  try {
    localStorage.setItem(CLE_STOCKAGE, theme);
  } catch {
    /* ignoré */
  }
  THEME.set(theme);
  appliquerTheme(theme);
}

/** Valeur d'une variable de couleur du mode courant (graphiques Chart.js, qui ne lisent pas le CSS). */
export function couleurTheme(nom: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
}
