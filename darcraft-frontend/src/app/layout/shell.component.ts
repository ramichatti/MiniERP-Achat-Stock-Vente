import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { t } from '../core/i18n/i18n';
import { TPipe } from '../core/i18n/t.pipe';
import { Produit } from '../core/models';
import { ProduitService, StockService } from '../core/services/api.services';
import { ApplicationService } from '../core/services/application.service';
import { AuthService } from '../core/services/auth.service';
import { initiales } from '../core/utils';
import { LangueComponent } from '../shared/langue.component';
import { LogoComponent } from '../shared/logo.component';

interface LienMenu {
  libelle: string;
  description: string;
  icone: string;
  lien: string;
  params?: Record<string, string>;
  admin?: boolean;
}

interface Menu {
  id: string;
  libelle: string;
  prefixes: string[];
  admin?: boolean;
  groupes: { titre: string; liens: LienMenu[] }[];
}

interface ResultatRecherche {
  libelle: string;
  detail: string;
  icone: string;
  lien: string;
  params?: Record<string, string>;
}

/** Interface principale façon Business Central : barre d'application + barre de navigation. */
@Component({
  selector: 'dc-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LogoComponent, LangueComponent, TPipe],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly router = inject(Router);
  private readonly stockService = inject(StockService);
  private readonly produitService = inject(ProduitService);
  readonly initiales = initiales;

  readonly menuOuvert = signal<string | null>(null);
  readonly panneau = signal<'alertes' | 'reglages' | 'profil' | null>(null);
  readonly navMobile = signal(false);
  readonly urlCourante = signal(this.router.url);
  readonly alertes = signal<Produit[]>([]);

  // Recherche « Tell Me »
  readonly rechercheOuverte = signal(false);
  readonly requete = signal('');
  readonly selection = signal(0);
  private readonly catalogue = signal<Produit[]>([]);

  readonly menus: Menu[] = [
    {
      id: 'ventes',
      libelle: t('Ventes'),
      prefixes: ['/ventes'],
      groupes: [
        {
          titre: t('Ventes'),
          liens: [
            { libelle: t('Nouvelle vente'), description: t('Saisir une vente au comptoir'), icone: 'bi-plus-square', lien: '/ventes/nouvelle' },
            { libelle: t('Factures de vente'), description: t('Historique des ventes'), icone: 'bi-receipt', lien: '/ventes' },
            { libelle: t('Ventes du jour'), description: t('Factures d’aujourd’hui'), icone: 'bi-calendar-day', lien: '/ventes', params: { periode: 'jour' } },
          ],
        },
      ],
    },
    {
      id: 'achats',
      libelle: t('Achats'),
      prefixes: ['/achats', '/fournisseurs'],
      groupes: [
        {
          titre: t('Achats'),
          liens: [
            { libelle: t('Nouvel achat'), description: t('Facture fournisseur, entrée en stock'), icone: 'bi-plus-square', lien: '/achats/nouveau', admin: true },
            { libelle: t('Factures d’achat'), description: t('Historique des achats'), icone: 'bi-receipt-cutoff', lien: '/achats' },
            { libelle: t('Achats du jour'), description: t('Achats d’aujourd’hui'), icone: 'bi-calendar-day', lien: '/achats', params: { periode: 'jour' } },
          ],
        },
        {
          titre: t('Référentiel'),
          liens: [{ libelle: t('Fournisseurs'), description: t('Ateliers et artisans'), icone: 'bi-building', lien: '/fournisseurs' }],
        },
      ],
    },
    {
      id: 'stock',
      libelle: t('Stock'),
      prefixes: ['/produits', '/categories', '/stock'],
      groupes: [
        {
          titre: t('Articles'),
          liens: [
            { libelle: t('Articles'), description: t('Catalogue produits'), icone: 'bi-box-seam', lien: '/produits' },
            { libelle: t('Catégories'), description: t('Familles d’articles'), icone: 'bi-tags', lien: '/categories' },
          ],
        },
        {
          titre: t('Stock'),
          liens: [
            { libelle: t('État du stock'), description: t('Niveaux et valorisation'), icone: 'bi-clipboard-data', lien: '/stock' },
            { libelle: t('Déclarer une casse'), description: t('Article cassé en magasin : sortie de stock'), icone: 'bi-heartbreak', lien: '/stock', params: { casse: 'oui' }, admin: true },
            { libelle: t('Écritures de stock'), description: t('Journal des mouvements'), icone: 'bi-arrow-left-right', lien: '/stock/mouvements', admin: true },
          ],
        },
      ],
    },
    {
      id: 'reporting',
      libelle: t('Reporting'),
      prefixes: ['/reporting'],
      admin: true,
      groupes: [
        {
          titre: t('Tableaux de bord'),
          liens: [
            { libelle: t('Dashboard Achat'), description: t('Analyse des achats (Power BI)'), icone: 'bi-bar-chart-line', lien: '/reporting/achats', admin: true },
            { libelle: t('Dashboard Vente'), description: t('Analyse des ventes (Power BI)'), icone: 'bi-graph-up-arrow', lien: '/reporting/ventes', admin: true },
          ],
        },
      ],
    },
    {
      id: 'admin',
      libelle: t('Administration'),
      prefixes: ['/utilisateurs', '/administration'],
      admin: true,
      groupes: [
        {
          titre: t('Sécurité'),
          liens: [{ libelle: t('Utilisateurs'), description: t('Comptes et rôles'), icone: 'bi-shield-lock', lien: '/utilisateurs', admin: true }],
        },
        {
          titre: t('Gestion de l’application'),
          liens: [
            {
              libelle: t('Paramètres de l’application'),
              description: t('Nom et logo de l’application'),
              icone: 'bi-sliders',
              lien: '/administration/application',
              admin: true,
            },
          ],
        },
      ],
    },
  ];

  /**
   * Menus selon le rôle. L'employé voit les ventes, les factures d'achat (sans en créer), les fournisseurs,
   * les articles, les catégories et l'état du stock (pas d'écritures de stock ni d'administration).
   */
  readonly menusVisibles = computed<Menu[]>(() => {
    const admin = this.auth.estAdmin();
    return this.menus
      .filter((m) => admin || !m.admin)
      .map((m) => ({
        ...m,
        groupes: m.groupes
          .map((g) => ({ ...g, liens: g.liens.filter((l) => admin || !l.admin) }))
          .filter((g) => g.liens.length),
      }));
  });

  /** Pages et tâches proposées par la recherche. */
  private readonly taches = computed<ResultatRecherche[]>(() => {
    const liste: ResultatRecherche[] = this.auth.estAdmin()
      ? [{ libelle: t('Tableau de bord'), detail: t('Accueil'), icone: 'bi-house', lien: '/tableau-de-bord' }]
      : [];
    for (const m of this.menusVisibles()) {
      for (const g of m.groupes) {
        for (const l of g.liens) {
          liste.push({ libelle: l.libelle, detail: `${m.libelle} · ${l.description}`, icone: l.icone, lien: l.lien, params: l.params });
        }
      }
    }
    liste.push({ libelle: t('Mon profil'), detail: t('Paramètres · Mot de passe'), icone: 'bi-person-circle', lien: '/profil' });
    return liste;
  });

  readonly resultats = computed(() => {
    const q = this.requete().trim().toLowerCase();
    const pages = this.taches().filter((r) => !q || r.libelle.toLowerCase().includes(q) || r.detail.toLowerCase().includes(q));
    const articles: ResultatRecherche[] = q.length < 2 ? [] : this.catalogue()
      .filter((p) => p.reference.toLowerCase().includes(q) || p.designation.toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({
        libelle: p.designation,
        detail: t('Article {ref} · stock {stock}', { ref: p.reference, stock: p.quantiteStock }),
        icone: 'bi-box',
        lien: '/produits',
        params: { q: p.reference },
      }));
    const documents: ResultatRecherche[] = [];
    if (/^fac/i.test(q)) documents.push({ libelle: t('Rechercher « {q} »', { q: this.requete().trim() }), detail: t('Factures de vente'), icone: 'bi-receipt', lien: '/ventes', params: { q: this.requete().trim() } });
    if (/^(ach|pur)/i.test(q)) documents.push({ libelle: t('Rechercher « {q} »', { q: this.requete().trim() }), detail: t('Factures d’achat'), icone: 'bi-receipt-cutoff', lien: '/achats', params: { q: this.requete().trim() } });
    return { pages: pages.slice(0, 8), articles, documents, tous: [...documents, ...pages.slice(0, 8), ...articles] };
  });

  constructor() {
    this.chargerAlertes();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.urlCourante.set((e as NavigationEnd).urlAfterRedirects);
      this.menuOuvert.set(null);
      this.panneau.set(null);
      this.navMobile.set(false);
      this.chargerAlertes();
    });
  }

  estActif(menu: Menu): boolean {
    return menu.prefixes.some((p) => this.urlCourante().startsWith(p));
  }

  basculerMenu(id: string): void {
    this.panneau.set(null);
    this.menuOuvert.set(this.menuOuvert() === id ? null : id);
  }

  basculerPanneau(p: 'alertes' | 'reglages' | 'profil'): void {
    this.menuOuvert.set(null);
    this.panneau.set(this.panneau() === p ? null : p);
  }

  fermerTout(): void {
    this.menuOuvert.set(null);
    this.panneau.set(null);
  }

  private chargerAlertes(): void {
    if (!this.auth.estConnecte()) return;
    this.stockService.alertes().subscribe({ next: (l) => this.alertes.set(l), error: () => undefined });
  }

  // ------------------------------------------------------------------ Recherche
  ouvrirRecherche(): void {
    this.fermerTout();
    this.requete.set('');
    this.selection.set(0);
    this.rechercheOuverte.set(true);
    if (!this.catalogue().length) {
      this.produitService.selection().subscribe((l) => this.catalogue.set(l));
    }
    setTimeout(() => document.getElementById('tell-me')?.focus(), 30);
  }

  aller(r: ResultatRecherche): void {
    this.rechercheOuverte.set(false);
    this.router.navigate([r.lien], { queryParams: r.params ?? {} });
  }

  clavierRecherche(e: KeyboardEvent): void {
    const tous = this.resultats().tous;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.selection.set(Math.min(this.selection() + 1, tous.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.selection.set(Math.max(this.selection() - 1, 0));
    } else if (e.key === 'Enter') {
      const r = tous[this.selection()];
      if (r) this.aller(r);
    }
  }

  index(r: ResultatRecherche): number {
    return this.resultats().tous.indexOf(r);
  }

  @HostListener('document:keydown', ['$event'])
  raccourcis(e: KeyboardEvent): void {
    if ((e.altKey && e.key.toLowerCase() === 'q') || (e.ctrlKey && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      this.ouvrirRecherche();
    } else if (e.key === 'Escape') {
      this.rechercheOuverte.set(false);
      this.fermerTout();
    }
  }

  deconnecter(): void {
    this.auth.logout();
  }
}
