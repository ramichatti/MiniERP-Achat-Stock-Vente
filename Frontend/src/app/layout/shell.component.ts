import { Component, ElementRef, HostListener, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ReclamationService } from '../core/services/reclamation.service';
import { VisageService } from '../core/services/visage.service';
import { AvatarComponent } from '../shared/avatar.component';
import { DatePipe } from '@angular/common';
import { IsActiveMatchOptions, NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { t } from '../core/i18n/i18n';
import { TPipe } from '../core/i18n/t.pipe';
import { CommandeAchat, Produit, Salaire, Vente } from '../core/models';
import { AchatService, ChargeService, ProduitService, StockService, VenteService } from '../core/services/api.services';
import { ApplicationService } from '../core/services/application.service';
import { AuthService } from '../core/services/auth.service';
import { PowerBiService } from '../core/services/powerbi.service';
import { initiales } from '../core/utils';
import { LOCALE } from '../core/i18n/i18n';
import { montant } from '../core/devise';
import { LangueComponent } from '../shared/langue.component';
import { ThemeComponent } from '../shared/theme.component';
import { NavigationComponent } from '../shared/navigation.component';
import { THEME } from '../core/theme';
import { LogoComponent } from '../shared/logo.component';

interface LienMenu {
  libelle: string;
  description: string;
  icone: string;
  lien: string;
  params?: Record<string, string>;
  admin?: boolean;
}

/** Couleur d'un groupe de liens (voir shared/_domaines.scss). */
type Domaine = 'vente' | 'achat' | 'catalogue' | 'stock' | 'gestion';

interface Menu {
  id: string;
  libelle: string;
  /** Icône de la section dans la barre latérale. */
  icone: string;
  prefixes: string[];
  admin?: boolean;
  groupes: { titre: string; domaine: Domaine; liens: LienMenu[] }[];
}

interface ResultatRecherche {
  libelle: string;
  detail: string;
  icone: string;
  /** Commande du routeur : '/ventes' ou ['/ventes', 12]. */
  lien: string | (string | number)[];
  params?: Record<string, string>;
  /** Texte aligné à droite (montant, stock). */
  droite?: string;
  /** Ligne « Voir tout » d'un groupe (style discret). */
  voirTout?: boolean;
}

interface GroupeRecherche {
  titre: string;
  items: ResultatRecherche[];
}

/** Minuscules sans accents, pour comparer « categorie » et « Catégorie ». */
function normaliser(v: string | null | undefined): string {
  return (v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}


/** Sections repliées et barre latérale masquée : mémorisées sur ce navigateur. */
const CLE_SECTIONS = 'darcraft.sidebar.fermees';
const CLE_MASQUEE = 'darcraft.sidebar.masquee';
/** Même seuil que le CSS : en dessous, la barre latérale devient un tiroir ouvert par le bouton ☰. */
const ECRAN_ETROIT = '(max-width: 960px)';

function lireSections(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_SECTIONS) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Interface principale façon Business Central : barre d'application et menus, soit en haut (pastilles
 * déroulantes), soit dans une barre latérale à gauche (Paramètres de l'application > Navigation).
 */
@Component({
  selector: 'dc-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LogoComponent, LangueComponent, ThemeComponent, NavigationComponent, TPipe, DatePipe, AvatarComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  host: {
    '[class.lateral]': 'app.navigationLaterale()',
    '[class.lateral-masquee]': 'app.navigationLaterale() && sidebarMasquee()',
  },
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly powerBi = inject(PowerBiService);
  /** Mode clair / sombre (icône de la ligne « Mode » du menu du profil). */
  readonly theme = THEME;
  readonly app = inject(ApplicationService);
  /** Face ID configuré : badge « vérifié » sur la photo de la barre du haut. */
  readonly visages = inject(VisageService);
  /** Réclamations : badge du menu (administrateur : à traiter ; employé : en attente de réponse). */
  readonly reclamations = inject(ReclamationService);
  readonly badgeReclamations = computed(() => {
    const c = this.reclamations.compteurs();
    return c ? c.ouvertes + (this.auth.estAdmin() ? 0 : c.enCours) : 0;
  });
  readonly faceIdVerifie = computed(() => this.app.moduleActif('FACEID') && this.visages.configure() === true);
  private readonly router = inject(Router);
  private readonly stockService = inject(StockService);
  private readonly produitService = inject(ProduitService);
  private readonly venteService = inject(VenteService);
  private readonly achatService = inject(AchatService);
  private readonly chargeService = inject(ChargeService);
  /** Employé : sa commission (%) et le montant gagné ce mois, affichés près de la recherche. */
  readonly monSalaire = signal<Salaire | null>(null);
  /** Montant formaté dans la devise de l'application. */
  readonly montant = montant;
  readonly initiales = initiales;

  readonly menuOuvert = signal<string | null>(null);
  readonly panneau = signal<'alertes' | 'reglages' | 'profil' | null>(null);
  readonly navMobile = signal(false);
  /** Barre latérale : sections repliées (identifiants des menus). */
  readonly sectionsFermees = signal<string[]>(lireSections());
  /** Barre latérale cachée sur grand écran (bouton ☰) pour laisser toute la largeur aux pages. */
  readonly sidebarMasquee = signal(localStorage.getItem(CLE_MASQUEE) === '1');
  /** Zone qui défile dans la barre latérale. */
  private readonly defile = viewChild<ElementRef<HTMLElement>>('defile');
  readonly urlCourante = signal(this.router.url);
  readonly alertes = signal<Produit[]>([]);

  // Recherche « Tell Me »
  readonly rechercheOuverte = signal(false);
  readonly requete = signal('');
  readonly selection = signal(0);
  private readonly catalogue = signal<Produit[]>([]);
  /** Factures trouvées par le serveur pour le texte saisi (3 caractères minimum). */
  private readonly documents = signal<{ q: string; ventes: Vente[]; nbVentes: number; achats: CommandeAchat[]; nbAchats: number } | null>(null);
  readonly chargementDocuments = signal(false);
  private minuterieDocuments: ReturnType<typeof setTimeout> | undefined;

  readonly menus: Menu[] = [
    {
      id: 'ventes',
      libelle: t('Ventes'),
      icone: 'bi-cart3',
      prefixes: ['/ventes'],
      groupes: [
        {
          titre: t('Ventes'),
          domaine: 'vente',
          liens: [
            { libelle: t('Nouvelle vente'), description: t('Saisir une vente au comptoir'), icone: 'bi-plus-square', lien: '/ventes/nouvelle' },
            { libelle: t('Factures de vente'), description: t('Historique des ventes'), icone: 'bi-receipt', lien: '/ventes' },
          ],
        },
      ],
    },
    {
      id: 'achats',
      libelle: t('Achats'),
      icone: 'bi-bag',
      prefixes: ['/achats', '/fournisseurs'],
      groupes: [
        {
          titre: t('Achats'),
          domaine: 'achat',
          liens: [
            { libelle: t('Nouvel achat'), description: t('Facture fournisseur, entrée en stock'), icone: 'bi-plus-square', lien: '/achats/nouveau', admin: true },
            { libelle: t('Factures d’achat'), description: t('Historique des achats'), icone: 'bi-receipt-cutoff', lien: '/achats' },
          ],
        },
        {
          titre: t('Référentiel'),
          domaine: 'achat',
          liens: [{ libelle: t('Fournisseurs'), description: t('Ateliers et artisans'), icone: 'bi-building', lien: '/fournisseurs' }],
        },
      ],
    },
    {
      id: 'stock',
      libelle: t('Stock'),
      icone: 'bi-box-seam',
      prefixes: ['/produits', '/categories', '/stock', '/a-commander'],
      groupes: [
        {
          titre: t('Articles'),
          domaine: 'catalogue',
          liens: [
            { libelle: t('Articles'), description: t('Catalogue produits'), icone: 'bi-box-seam', lien: '/produits' },
            { libelle: t('Catégories'), description: t('Familles d’articles'), icone: 'bi-tags', lien: '/categories' },
          ],
        },
        {
          titre: t('Stock'),
          domaine: 'stock',
          liens: [
            { libelle: t('État du stock'), description: t('Niveaux et valorisation'), icone: 'bi-clipboard-data', lien: '/stock' },
            { libelle: t('À commander'), description: t('Articles au seuil ou en rupture'), icone: 'bi-cart-plus', lien: '/a-commander' },
            { libelle: t('Déclarer une casse'), description: t('Article cassé en magasin : sortie de stock'), icone: 'bi-heartbreak', lien: '/stock', params: { casse: 'oui' } },
            { libelle: t('Écritures de stock'), description: t('Journal des mouvements'), icone: 'bi-arrow-left-right', lien: '/stock/mouvements' },
          ],
        },
      ],
    },
    {
      id: 'reclamations',
      libelle: t('Réclamations'),
      icone: 'bi-chat-square-text',
      prefixes: ['/reclamations'],
      groupes: [
        {
          titre: t('Réclamations'),
          domaine: 'gestion',
          liens: [
            { libelle: t('Nouvelle réclamation'), description: t('Signaler un problème à l’administrateur'), icone: 'bi-plus-square', lien: '/reclamations', params: { nouvelle: 'oui' } },
            { libelle: t('Réclamations'), description: t('Suivi et traitement des réclamations'), icone: 'bi-chat-square-text', lien: '/reclamations' },
          ],
        },
      ],
    },
    {
      id: 'reporting',
      libelle: t('Power BI'),
      icone: 'bi-bar-chart-line',
      prefixes: ['/reporting'],
      admin: true,
      groupes: [
        {
          titre: t('Tableaux de bord'),
          domaine: 'gestion',
          // Remplis avec les tableaux actifs de Administration > Gestion Power BI (voir menusVisibles)
          liens: [],
        },
      ],
    },
  ];

  /** Lien d'un sous-menu surligné seulement sur sa page exacte (« État du stock » ≠ « Déclarer une casse »). */
  readonly lienExact: IsActiveMatchOptions = { paths: 'exact', queryParams: 'exact', fragment: 'ignored', matrixParams: 'ignored' };

  /** Administration (administrateur seulement) : dans le menu du profil, pas dans la barre. */
  private readonly tousLiensAdmin: LienMenu[] = [
    { libelle: t('Utilisateurs'), description: t('Comptes et rôles'), icone: 'bi-people', lien: '/utilisateurs' },
    { libelle: t('Power BI'), description: t('Tableaux de bord du menu Power BI'), icone: 'bi-bar-chart-line', lien: '/administration/powerbi' },
    { libelle: t('Paramètres de l’application'), description: t('Nom, logo, couleur et devise'), icone: 'bi-sliders', lien: '/administration/application' },
  ];

  /** Liens d'administration des modules actifs (Power BI masqué si le module est désactivé). */
  readonly liensAdmin = computed(() => this.tousLiensAdmin.filter((l) => this.app.lienActif(l.lien)));

  /** Avatar entouré quand la page ouverte vient du menu du profil (profil, utilisateurs, paramètres). */
  readonly profilActif = computed(() => ['/profil', '/utilisateurs', '/administration'].some((p) => this.urlCourante().startsWith(p)));

  /**
   * Menus selon le rôle. L'employé voit les ventes, les factures d'achat (sans en créer), les fournisseurs,
   * les articles, les catégories et l'état du stock (pas d'écritures de stock ni d'administration).
   */
  readonly menusVisibles = computed<Menu[]>(() => {
    const admin = this.auth.estAdmin();
    // Power BI : un lien par tableau actif ; aucun tableau → lien vers la page de gestion pour en ajouter
    const tableaux = this.powerBi.menu();
    const liensPowerBi: LienMenu[] = tableaux.length
      ? tableaux.map((r) => ({ libelle: r.nom, description: r.description ?? t('Tableau de bord Power BI'), icone: 'bi-bar-chart-line', lien: `/reporting/${r.id}`, admin: true }))
      : [{ libelle: t('Ajouter un tableau'), description: t('Aucun tableau : ajoutez-en un dans Administration › Power BI'), icone: 'bi-plus-circle', lien: '/administration/powerbi', admin: true }];
    return this.menus
      .filter((m) => admin || !m.admin)
      .map((m) => ({
        ...m,
        groupes: m.groupes
          // Liens des modules désactivés retirés (Paramètres de l'application > Modules)
          .map((g) => ({ ...g, liens: (m.id === 'reporting' ? liensPowerBi : g.liens).filter((l) => (admin || !l.admin) && this.app.lienActif(l.lien)) }))
          .filter((g) => g.liens.length),
      }))
      .filter((m) => m.groupes.length);
  });

  /** Pages et tâches proposées par la recherche. */
  private readonly taches = computed<ResultatRecherche[]>(() => {
    const liste: ResultatRecherche[] = [
      { libelle: t('Accueil'), detail: t('Actions rapides'), icone: 'bi-house', lien: '/accueil' },
    ];
    if (this.auth.estAdmin()) {
      liste.push({ libelle: t('Tableau de bord'), detail: t('Indicateurs et statistiques'), icone: 'bi-speedometer2', lien: '/tableau-de-bord' });
    }
    for (const m of this.menusVisibles()) {
      for (const g of m.groupes) {
        for (const l of g.liens) {
          liste.push({ libelle: l.libelle, detail: `${m.libelle} · ${l.description}`, icone: l.icone, lien: l.lien, params: l.params });
        }
      }
    }
    if (this.auth.estAdmin()) {
      for (const l of this.liensAdmin()) {
        liste.push({ libelle: l.libelle, detail: `${t('Administration')} · ${l.description}`, icone: l.icone, lien: l.lien });
      }
    }
    liste.push({ libelle: t('Mon profil'), detail: t('Paramètres · Mot de passe'), icone: 'bi-person-circle', lien: '/profil' });
    return liste;
  });

  readonly resultats = computed(() => {
    const brut = this.requete().trim();
    const q = normaliser(brut);
    const groupes: GroupeRecherche[] = [];

    // Pages et tâches (accès rapide quand rien n'est saisi)
    const pages = this.taches().filter((r) => !q || normaliser(r.libelle).includes(q) || normaliser(r.detail).includes(q)).slice(0, q ? 6 : 8);

    // Articles : SKU, code-barres, nom ou catégorie ; un code scanné (exact) passe en premier
    const exact = q ? this.catalogue().find((p) => normaliser(p.codeBarres) === q || normaliser(p.sku) === q) : undefined;
    const articles: ResultatRecherche[] = q.length < 2 ? [] : this.catalogue()
      .filter((p) => [p.sku, p.codeBarres, p.designation, p.categorieNom, p.sousCategorieNom].some((v) => normaliser(v).includes(q)))
      .sort((a, b) => (a === exact ? -1 : b === exact ? 1 : 0))
      .slice(0, 6)
      .map((p) => ({
        libelle: p.designation,
        detail: `${p.sku} · ${p.categorieNom}`,
        icone: 'bi-box-seam',
        lien: '/produits',
        params: { q: p.sku },
        droite: t('Stock {n}', { n: p.quantiteStock }),
      }));

    // Factures (serveur) : n°, fournisseur, article…
    const d = this.documents();
    const docsAJour = d && d.q === brut;
    const ventes: ResultatRecherche[] = docsAJour
      ? d.ventes.map((v) => ({
          libelle: v.numero,
          detail: `${new Date(v.dateVente).toLocaleDateString(LOCALE)} · ${v.vendeur ?? ''}`,
          icone: 'bi-receipt',
          lien: ['/ventes', v.id],
          droite: montant(v.totalTTC),
        }))
      : [];
    if (docsAJour && d.nbVentes > d.ventes.length) {
      ventes.push({ libelle: t('Voir les {n} factures de vente', { n: d.nbVentes }), detail: '', icone: 'bi-arrow-right', lien: '/ventes', params: { q: brut }, voirTout: true });
    }
    const achats: ResultatRecherche[] = docsAJour
      ? d.achats.map((c) => ({
          libelle: c.numero,
          detail: `${new Date(c.dateAchat).toLocaleDateString(LOCALE)} · ${c.fournisseurNom}`,
          icone: 'bi-receipt-cutoff',
          lien: ['/achats', c.id],
          droite: montant(c.montantTotal),
        }))
      : [];
    if (docsAJour && d.nbAchats > d.achats.length) {
      achats.push({ libelle: t('Voir les {n} factures d’achat', { n: d.nbAchats }), detail: '', icone: 'bi-arrow-right', lien: '/achats', params: { q: brut }, voirTout: true });
    }

    // Un code scanné ou un n° de facture : ces résultats d'abord
    const numeroFacture = /^(fac|ach)/i.test(brut);
    if (exact) groupes.push({ titre: t('Articles'), items: articles });
    if (numeroFacture) {
      if (ventes.length) groupes.push({ titre: t('Factures de vente'), items: ventes });
      if (achats.length) groupes.push({ titre: t('Factures d’achat'), items: achats });
    }
    if (pages.length) groupes.push({ titre: q ? t('Pages et tâches') : t('Accès rapide'), items: pages });
    if (!exact && articles.length) groupes.push({ titre: t('Articles'), items: articles });
    if (!numeroFacture) {
      if (ventes.length) groupes.push({ titre: t('Factures de vente'), items: ventes });
      if (achats.length) groupes.push({ titre: t('Factures d’achat'), items: achats });
    }
    return { groupes, tous: groupes.flatMap((g) => g.items) };
  });

  /** Découpe un texte pour surligner la partie qui correspond à la recherche (sans tenir compte des accents). */
  surligner(texte: string): { t: string; m: boolean }[] {
    const q = normaliser(this.requete().trim());
    const i = q ? normaliser(texte).indexOf(q) : -1;
    if (i < 0) return [{ t: texte, m: false }];
    return [
      { t: texte.slice(0, i), m: false },
      { t: texte.slice(i, i + q.length), m: true },
      { t: texte.slice(i + q.length), m: false },
    ].filter((s) => s.t);
  }

  constructor() {
    // Badge Face ID : état du visage de l'utilisateur connecté (module Face ID actif seulement)
    this.visages.configure.set(null);
    if (this.app.moduleActif('FACEID')) {
      this.visages.etat().subscribe({ error: () => this.visages.configure.set(false) });
    }
    // Module Stock ou Charges désactivé dans les paramètres : alertes et commission retirées tout de suite
    effect(() => {
      if (!this.app.moduleActif('STOCK')) this.alertes.set([]);
      if (!this.app.moduleActif('CHARGES') || !this.app.moduleActif('VENTES')) this.monSalaire.set(null);
    });
    this.chargerAlertes();
    // Tableaux Power BI du menu (administrateur seulement)
    effect(() => {
      if (this.auth.estAdmin() && this.app.moduleActif('POWERBI')) this.powerBi.rafraichirMenu();
    });
    // Factures : recherche au serveur 250 ms après la dernière frappe
    effect(() => {
      const q = this.requete().trim();
      clearTimeout(this.minuterieDocuments);
      if (!this.rechercheOuverte() || q.length < 3) {
        this.documents.set(null);
        this.chargementDocuments.set(false);
        return;
      }
      this.chargementDocuments.set(true);
      this.minuterieDocuments = setTimeout(() => this.chercherDocuments(q), 250);
    });
    // Menus fermés dès le clic sur un lien : la fenêtre de mot de passe (pages d'administration) ne passe pas dessous
    this.router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => {
      this.menuOuvert.set(null);
      this.panneau.set(null);
      this.navMobile.set(false);
    });
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.urlCourante.set((e as NavigationEnd).urlAfterRedirects);
      this.menuOuvert.set(null);
      this.panneau.set(null);
      this.navMobile.set(false);
      this.chargerAlertes();
      // Barre latérale : la page ouverte reste visible dans la zone qui défile
      if (this.app.navigationLaterale()) setTimeout(() => this.montrerPageActive());
    });
  }

  /** Fait défiler la barre latérale jusqu'au lien de la page ouverte s'il est caché (centré). */
  private montrerPageActive(): void {
    const zone = this.defile()?.nativeElement;
    const lien = zone?.querySelector<HTMLElement>('.sb-lien.actif, .sb-item.actif');
    if (!zone || !lien) return;
    const z = zone.getBoundingClientRect();
    const l = lien.getBoundingClientRect();
    if (l.top < z.top + 8 || l.bottom > z.bottom - 8) {
      zone.scrollTop += l.top - z.top - (z.height - l.height) / 2;
    }
  }

  estActif(menu: Menu): boolean {
    return menu.prefixes.some((p) => this.urlCourante().startsWith(p));
  }

  basculerMenu(id: string): void {
    this.panneau.set(null);
    this.menuOuvert.set(this.menuOuvert() === id ? null : id);
  }

  /** Écran avec souris (pas tactile) : notifications et profil suivent le survol de leur bouton. */
  private readonly avecSouris = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  private minuterieSurvol: ReturnType<typeof setTimeout> | undefined;

  /** Survol du bouton ou du panneau : ouvre tout de suite ; quitte : ferme après un court délai (passage bouton → panneau). */
  survolPanneau(p: 'alertes' | 'profil', dedans: boolean): void {
    if (!this.avecSouris) return;
    clearTimeout(this.minuterieSurvol);
    if (dedans) {
      this.menuOuvert.set(null);
      this.panneau.set(p);
    } else {
      this.minuterieSurvol = setTimeout(() => {
        if (this.panneau() === p) this.panneau.set(null);
      }, 180);
    }
  }

  basculerPanneau(p: 'alertes' | 'reglages' | 'profil'): void {
    this.menuOuvert.set(null);
    // Souris : le survol a déjà ouvert le panneau, le clic ne doit pas le refermer
    if ((p === 'profil' || p === 'alertes') && this.avecSouris) {
      this.panneau.set('profil');
      return;
    }
    this.panneau.set(this.panneau() === p ? null : p);
  }

  /**
   * Bouton ☰. Barre en haut : panneau des menus (téléphone). Barre latérale : tiroir sur téléphone,
   * sinon affiche / masque la barre (choix mémorisé).
   */
  basculerNavigation(): void {
    if (this.app.navigationLaterale() && !matchMedia(ECRAN_ETROIT).matches) {
      const masquee = !this.sidebarMasquee();
      this.sidebarMasquee.set(masquee);
      localStorage.setItem(CLE_MASQUEE, masquee ? '1' : '0');
      return;
    }
    this.menuOuvert.set(null);
    this.panneau.set(null);
    this.navMobile.set(!this.navMobile());
  }

  sectionFermee(id: string): boolean {
    return this.sectionsFermees().includes(id);
  }

  /** Replie / déplie une section de la barre latérale. */
  basculerSection(id: string): void {
    const fermees = this.sectionFermee(id) ? this.sectionsFermees().filter((x) => x !== id) : [...this.sectionsFermees(), id];
    this.sectionsFermees.set(fermees);
    localStorage.setItem(CLE_SECTIONS, JSON.stringify(fermees));
  }

  fermerTout(): void {
    this.menuOuvert.set(null);
    this.panneau.set(null);
    this.navMobile.set(false);
  }

  private chargerAlertes(): void {
    if (!this.auth.estConnecte()) return;
    // Réclamations : compteur du badge
    if (this.app.moduleActif('RECLAMATIONS')) this.reclamations.rafraichirCompteurs();
    // Alertes de stock et commission : seulement si leurs modules sont actifs
    if (this.app.moduleActif('STOCK')) {
      this.stockService.alertes().subscribe({ next: (l) => this.alertes.set(l), error: () => undefined });
    } else {
      this.alertes.set([]);
    }
    // Recalculé à chaque page : une vente enregistrée met le montant à jour
    if (!this.app.moduleActif('CHARGES') || !this.app.moduleActif('VENTES')) {
      this.monSalaire.set(null);
    } else if (!this.auth.estAdmin()) {
      this.chargeService.monSalaire().subscribe({ next: (s) => this.monSalaire.set(s), error: () => undefined });
    }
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
    this.router.navigate(Array.isArray(r.lien) ? r.lien : [r.lien], { queryParams: r.params ?? {} });
  }

  private chercherDocuments(q: string): void {
    let ventes: Vente[] = [], nbVentes = 0, achats: CommandeAchat[] = [], nbAchats = 0, restants = 2;
    const fin = () => {
      if (--restants > 0 || this.requete().trim() !== q) return;
      this.documents.set({ q, ventes, nbVentes, achats, nbAchats });
      this.chargementDocuments.set(false);
    };
    // Factures des modules désactivés : pas de recherche
    if (this.app.moduleActif('VENTES')) {
      this.venteService.rechercher({ q, size: 3 }).subscribe({
        next: (p) => { ventes = p.content; nbVentes = p.totalElements; fin(); },
        error: () => fin(),
      });
    } else fin();
    if (this.app.moduleActif('ACHATS')) {
      this.achatService.rechercher({ q, size: 3 }).subscribe({
        next: (p) => { achats = p.content; nbAchats = p.totalElements; fin(); },
        error: () => fin(),
      });
    } else fin();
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

  /** Date courte d'une notification : « 15:09 » aujourd'hui, « Hier », sinon « 02/12 ». */
  quand(iso: string): string {
    const d = new Date(iso);
    const jour = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const ecart = Math.round((jour(new Date()) - jour(d)) / 86_400_000);
    if (ecart === 0) return d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    if (ecart === 1) return t('Hier');
    return d.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
  }

  deconnecter(): void {
    this.auth.logout();
  }
}
