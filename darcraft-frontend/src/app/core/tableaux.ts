/**
 * Listes sur téléphone : chaque ligne de tableau (table.table) s'affiche en carte (styles.scss).
 * Pour cela, chaque cellule reçoit le titre de sa colonne (data-label, affiché au-dessus de la
 * valeur) et les cellules sans contenu sont marquées (data-vide, masquées dans la carte).
 *
 * Un seul observateur pour toute l'application : les tableaux n'ont rien à déclarer, et les
 * cellules ajoutées ou modifiées (pagination, recherche, tri) sont étiquetées au fil de l'eau.
 */
export function etiqueterTableaux(): void {
  let prevu = false;
  const planifier = () => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(() => {
      prevu = false;
      document.querySelectorAll<HTMLTableElement>('table.table').forEach(etiqueter);
    });
  };
  // Seuls les nœuds et les textes sont observés : poser les attributs ne relance pas l'observateur
  new MutationObserver(planifier).observe(document.body, { childList: true, subtree: true, characterData: true });
  planifier();
}

function etiqueter(table: HTMLTableElement): void {
  const titres = Array.from(table.tHead?.rows[0]?.cells ?? []).flatMap((th) =>
    Array<string>(th.colSpan || 1).fill(texte(th)),
  );
  for (const section of [...Array.from(table.tBodies), table.tFoot]) {
    for (const ligne of Array.from(section?.rows ?? [])) {
      let colonne = 0;
      for (const cellule of Array.from(ligne.cells)) {
        poser(cellule, 'label', titres[colonne] ?? '');
        poser(cellule, 'vide', estVide(cellule) ? '' : null);
        colonne += cellule.colSpan || 1;
      }
    }
  }
}

/** Titre de colonne sans les flèches de tri ni les espaces superflus. */
function texte(th: HTMLTableCellElement): string {
  return (th.textContent ?? '').replace(/[↑↓▲▼⇅]/g, '').replace(/\s+/g, ' ').trim();
}

/** Cellule sans texte ni élément utile (champ, bouton, image, icône). */
function estVide(td: HTMLTableCellElement): boolean {
  return !(td.textContent ?? '').trim() && !td.querySelector('input, select, textarea, button, img, svg, i, a');
}

function poser(el: HTMLElement, cle: string, valeur: string | null): void {
  if (valeur === null) {
    if (cle in el.dataset) delete el.dataset[cle];
  } else if (el.dataset[cle] !== valeur) {
    el.dataset[cle] = valeur;
  }
}
