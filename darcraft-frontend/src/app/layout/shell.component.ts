import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Produit } from '../core/models';
import { ProduitService, StockService } from '../core/services/api.services';
import { ApplicationService } from '../core/services/application.service';
import { AuthService } from '../core/services/auth.service';
import { initiales } from '../core/utils';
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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LogoComponent],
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
  readonly panneau = signal<'alertes' | 'reglages' | 'aide' | 'profil' | null>(null);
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
      libelle: 'Ventes',
      prefixes: ['/ventes'],
      groupes: [
        {
          titre: 'Ventes',
          liens: [
            { libelle: 'Nouvelle vente', description: 'Saisir une vente au comptoir', icone: 'bi-plus-square', lien: '/ventes/nouvelle' },
            { libelle: 'Factures de vente', description: 'Historique des ventes', icone: 'bi-receipt', lien: '/ventes' },
            { libelle: 'Ventes du jour', description: 'Factures d’aujourd’hui', icone: 'bi-calendar-day', lien: '/ventes', params: { periode: 'jour' } },
          ],
        },
      ],
    },
    {
      id: 'achats',
      libelle: 'Achats',
      prefixes: ['/achats', '/fournisseurs'],
      groupes: [
        {
          titre: 'Achats',
          liens: [
            { libelle: 'Nouvel achat', description: 'Facture fournisseur, entrée en stock', icone: 'bi-plus-square', lien: '/achats/nouveau' },
            { libelle: 'Factures d’achat', description: 'Historique des achats', icone: 'bi-receipt-cutoff', lien: '/achats' },
            { libelle: 'Achats du jour', description: 'Achats d’aujourd’hui', icone: 'bi-calendar-day', lien: '/achats', params: { periode: 'jour' } },
          ],
        },
        {
          titre: 'Référentiel',
          liens: [{ libelle: 'Fournisseurs', description: 'Ateliers et artisans', icone: 'bi-building', lien: '/fournisseurs' }],
        },
      ],
    },
    {
      id: 'stock',
      libelle: 'Stock',
      prefixes: ['/produits', '/categories', '/stock'],
      groupes: [
        {
          titre: 'Articles',
          liens: [
            { libelle: 'Articles', description: 'Catalogue produits', icone: 'bi-box-seam', lien: '/produits' },
            { libelle: 'Catégories', description: 'Familles d’articles', icone: 'bi-tags', lien: '/categories' },
          ],
        },
        {
          titre: 'Stock',
          liens: [
            { libelle: 'État du stock', description: 'Niveaux et valorisation', icone: 'bi-clipboard-data', lien: '/stock' },
            { libelle: 'Écritures de stock', description: 'Journal des mouvements', icone: 'bi-arrow-left-right', lien: '/stock/mouvements' },
          ],
        },
      ],
    },
    {
      id: 'admin',
      libelle: 'Administration',
      prefixes: ['/utilisateurs', '/administration'],
      admin: true,
      groupes: [
        {
          titre: 'Sécurité',
          liens: [{ libelle: 'Utilisateurs', description: 'Comptes et rôles', icone: 'bi-shield-lock', lien: '/utilisateurs', admin: true }],
        },
        {
          titre: 'Gestion de l’application',
          liens: [
            {
              libelle: 'Paramètres de l’application',
              description: 'Nom et logo de l’application',
              icone: 'bi-sliders',
              lien: '/administration/application',
              admin: true,
            },
          ],
        },
      ],
    },
  ];

  readonly menusVisibles = computed(() => this.menus.filter((m) => !m.admin || this.auth.estAdmin()));

  /** Pages et tâches proposées par la recherche. */
  private readonly taches = computed<ResultatRecherche[]>(() => {
    const t: ResultatRecherche[] = [{ libelle: 'Tableau de bord', detail: 'Role Center', icone: 'bi-house', lien: '/tableau-de-bord' }];
    for (const m of this.menusVisibles()) {
      for (const g of m.groupes) {
        for (const l of g.liens) {
          t.push({ libelle: l.libelle, detail: `${m.libelle} · ${l.description}`, icone: l.icone, lien: l.lien, params: l.params });
        }
      }
    }
    t.push({ libelle: 'Mon profil', detail: 'Paramètres · Mot de passe', icone: 'bi-person-circle', lien: '/profil' });
    return t;
  });

  readonly resultats = computed(() => {
    const q = this.requete().trim().toLowerCase();
    const pages = this.taches().filter((t) => !q || t.libelle.toLowerCase().includes(q) || t.detail.toLowerCase().includes(q));
    const articles: ResultatRecherche[] = q.length < 2 ? [] : this.catalogue()
      .filter((p) => p.reference.toLowerCase().includes(q) || p.designation.toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({
        libelle: p.designation,
        detail: `Article ${p.reference} · stock ${p.quantiteStock}`,
        icone: 'bi-box',
        lien: '/produits',
        params: { q: p.reference },
      }));
    const documents: ResultatRecherche[] = [];
    if (/^fac/i.test(q)) documents.push({ libelle: `Rechercher « ${this.requete().trim()} »`, detail: 'Factures de vente', icone: 'bi-receipt', lien: '/ventes', params: { q: this.requete().trim() } });
    if (/^ach/i.test(q)) documents.push({ libelle: `Rechercher « ${this.requete().trim()} »`, detail: 'Factures d’achat', icone: 'bi-receipt-cutoff', lien: '/achats', params: { q: this.requete().trim() } });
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

  basculerPanneau(p: 'alertes' | 'reglages' | 'aide' | 'profil'): void {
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
