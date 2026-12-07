/**
 * Modules de l'ERP activables par l'administrateur (Paramètres de l'application > Modules).
 * Un module désactivé disparaît des menus, de la recherche, de l'accueil, du tableau de bord
 * et de toutes les pages ; ses adresses redirigent vers l'accueil et ses API répondent 403.
 * Articles et catégories (catalogue) restent toujours actifs.
 */
export type CodeModule = 'ACHATS' | 'VENTES' | 'STOCK' | 'POWERBI' | 'CHARGES' | 'FACEID' | 'RECLAMATIONS';

export interface DefinitionModule {
  code: CodeModule;
  libelle: string;
  description: string;
  icone: string;
  /** Pages et fonctions retirées quand le module est désactivé. */
  pages: string[];
  /** Préfixes d'URL des pages du module. */
  prefixes: string[];
}

export const MODULES: DefinitionModule[] = [
  {
    code: 'VENTES',
    libelle: 'Ventes',
    description: 'Ventes au comptoir et factures clients',
    icone: 'bi-cart3',
    pages: ['Nouvelle vente', 'Factures de vente', 'Ventes par employé'],
    prefixes: ['/ventes'],
  },
  {
    code: 'ACHATS',
    libelle: 'Achats',
    description: 'Factures fournisseurs et entrées en stock',
    icone: 'bi-bag',
    pages: ['Nouvel achat', 'Factures d’achat', 'Fournisseurs'],
    prefixes: ['/achats', '/fournisseurs'],
  },
  {
    code: 'STOCK',
    libelle: 'Stock',
    description: 'Niveaux de stock, casses et réapprovisionnement',
    icone: 'bi-box-seam',
    pages: ['État du stock', 'À commander', 'Casses', 'Écritures de stock', 'Alertes de stock'],
    prefixes: ['/stock', '/a-commander'],
  },
  {
    code: 'CHARGES',
    libelle: 'Charges',
    description: 'Salaires, commissions et frais du mois',
    icone: 'bi-cash-coin',
    pages: ['Charges', 'Salaires des employés', 'Commission des employés'],
    prefixes: ['/charges'],
  },
  {
    code: 'POWERBI',
    libelle: 'Power BI',
    description: 'Tableaux de bord Power BI intégrés',
    icone: 'bi-bar-chart-line',
    pages: ['Menu Power BI', 'Administration › Power BI'],
    prefixes: ['/reporting', '/administration/powerbi'],
  },
  {
    code: 'RECLAMATIONS',
    libelle: 'Réclamations',
    description: 'Les employés signalent un problème, l’administrateur le traite',
    icone: 'bi-chat-square-text',
    pages: ['Nouvelle réclamation', 'Suivi des réclamations', 'Traitement par l’administrateur'],
    prefixes: ['/reclamations'],
  },
  {
    code: 'FACEID',
    libelle: 'Connexion par Face ID',
    description: 'Connexion sans mot de passe en regardant la caméra',
    icone: 'bi-person-bounding-box',
    pages: ['Bouton « Se connecter avec Face ID »', 'Configuration dans Mon profil'],
    // Pas de page propre : bouton de connexion et carte du profil
    prefixes: [],
  },
];

/** Module d'une adresse de l'application (null : toujours disponible). */
export function moduleDuLien(lien: string): CodeModule | null {
  const chemin = lien.split(/[?#]/)[0];
  for (const m of MODULES) {
    if (m.prefixes.some((p) => chemin === p || chemin.startsWith(p + '/'))) return m.code;
  }
  return null;
}

/**
 * <html data-sans-ventes data-sans-achats …> : les éléments marqués data-module="VENTES" (tuiles,
 * cartes, boutons) sont masqués par styles.scss quand leur module est désactivé.
 */
export function appliquerModules(inactifs: readonly string[] | null | undefined): void {
  const racine = document.documentElement;
  for (const m of MODULES) {
    racine.toggleAttribute(`data-sans-${m.code.toLowerCase()}`, !!inactifs?.includes(m.code));
  }
}
