import { signal } from '@angular/core';
import { Navigation } from './models';

/**
 * Position des menus choisie par chaque utilisateur dans le menu du profil (sous Langue et Mode) :
 * barre latérale (GAUCHE) ou barre en haut (HAUT). Gardée dans le navigateur, comme la langue et le mode.
 * null = pas encore choisi : la valeur par défaut de l'application s'applique.
 */
const CLE_STOCKAGE = 'darcraft.navigation';

function lireNavigation(): Navigation | null {
  try {
    const valeur = localStorage.getItem(CLE_STOCKAGE);
    if (valeur === 'GAUCHE' || valeur === 'HAUT') return valeur;
  } catch {
    /* stockage indisponible */
  }
  return null;
}

/** Choix de l'utilisateur (null = valeur par défaut de l'application). */
export const NAVIGATION = signal<Navigation | null>(lireNavigation());

/** Enregistre la position des menus et l'applique tout de suite. */
export function changerNavigation(navigation: Navigation): void {
  try {
    localStorage.setItem(CLE_STOCKAGE, navigation);
  } catch {
    /* ignoré */
  }
  NAVIGATION.set(navigation);
}
