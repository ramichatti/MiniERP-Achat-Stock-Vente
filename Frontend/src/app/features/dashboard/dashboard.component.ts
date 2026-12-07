import { DatePipe } from '@angular/common';
import { VisageService } from '../../core/services/visage.service';
import { ApplicationService } from '../../core/services/application.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { Component, ElementRef, OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { arrondi3 } from '../../core/utils';
import { ChargesMois, Dashboard, MouvementStock } from '../../core/models';
import { ChargeService, DashboardService, StockService } from '../../core/services/api.services';
import { TndPipe } from '../../shared/tnd.pipe';
import { deviseCourante, montant } from '../../core/devise';
import { couleurCourante } from '../../core/couleur';
import { couleurTheme, THEME } from '../../core/theme';
import { LOCALE, t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

Chart.register(...registerables);

const FORMAT_DT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const FORMAT_PCT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

type Periode = 'mois' | 'annee' | 'total';
type PeriodeEmploye = 'mois' | 'annee';

/**
 * Tableau de bord du gérant : ventes, achats, gain net (ventes - achats), stock et activité.
 * Même style que l'Accueil : bandeau de bienvenue, sections titrées, cartes colorées par domaine.
 */
@Component({
  selector: 'dc-dashboard',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, AvatarComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnDestroy {
  /** Symbole de la devise de l'application (DT par défaut). */
  readonly symbole = deviseCourante().symbole;
  private readonly service = inject(DashboardService);
  private readonly chargeService = inject(ChargeService);
  private readonly stockService = inject(StockService);

  readonly data = signal<Dashboard | null>(null);
  readonly chargement = signal(true);
  /** Salaires, charges et résultat du mois en cours (page Charges). */
  readonly chargesMois = signal<ChargesMois | null>(null);
  /** Casses déclarées depuis le début du mois (écritures « Sortie casse »). */
  readonly casses = signal<MouvementStock[]>([]);
  readonly piecesCassees = computed(() => this.casses().reduce((s, m) => s + m.quantite, 0));

  /** Période du bilan (gain net). */
  readonly periode = signal<Periode>('mois');
  readonly periodes: { id: Periode; libelle: string }[] = [
    { id: 'mois', libelle: t('Ce mois') },
    { id: 'annee', libelle: t('Cette année') },
    { id: 'total', libelle: t('Depuis le début') },
  ];

  /** Période du classement des ventes par employé. */
  readonly periodeEmploye = signal<PeriodeEmploye>('mois');
  readonly periodesEmploye: { id: PeriodeEmploye; libelle: string }[] = [
    { id: 'mois', libelle: t('Ce mois') },
    { id: 'annee', libelle: t('Cette année') },
  ];

  /** Classement des vendeurs : part du chiffre d'affaires, panier moyen et largeur de barre (le meilleur = 100 %). */
  readonly ventesEmployes = computed(() => {
    const d = this.data();
    if (!d) return { lignes: [], total: 0, ventes: 0 };
    const liste = (this.periodeEmploye() === 'mois' ? d.ventesParEmployeMois : d.ventesParEmployeAnnee) ?? [];
    const total = arrondi3(liste.reduce((s, e) => s + e.montant, 0));
    const max = Math.max(0, ...liste.map((e) => e.montant));
    return {
      total,
      ventes: liste.reduce((s, e) => s + e.nombreVentes, 0),
      lignes: liste.map((e) => ({
        ...e,
        part: total > 0 ? (e.montant / total) * 100 : 0,
        barre: max > 0 ? (e.montant / max) * 100 : 0,
        panier: e.nombreVentes ? arrondi3(e.montant / e.nombreVentes) : 0,
      })),
    };
  });

  private readonly canvasCa = viewChild<ElementRef<HTMLCanvasElement>>('chartCa');
  /** Graphique affiché : détruit avant d'être redessiné. */
  private charts: { destroy(): void }[] = [];

  /** « décembre 2026 » : mois des indicateurs. */
  readonly moisCourant = new Date().toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  readonly moisPrecedent = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toLocaleDateString(LOCALE, { month: 'long' });

  /** Évolution du CA du mois par rapport au mois précédent (en %). */
  readonly evolution = computed(() => {
    const d = this.data();
    if (!d || !d.chiffreAffairesMoisPrecedent) return null;
    return ((d.chiffreAffairesMois - d.chiffreAffairesMoisPrecedent) / d.chiffreAffairesMoisPrecedent) * 100;
  });

  /** Gain net du mois = ventes du mois - achats du mois. */
  readonly gainMois = computed(() => {
    const d = this.data();
    return d ? arrondi3(d.chiffreAffairesMois - d.achatsMois) : 0;
  });

  /** Écart du gain net avec le mois précédent (en DT), null s'il n'y a rien à comparer. */
  readonly ecartGain = computed(() => {
    const d = this.data();
    if (!d || (!d.chiffreAffairesMoisPrecedent && !d.achatsMoisPrecedent)) return null;
    return arrondi3(this.gainMois() - (d.chiffreAffairesMoisPrecedent - d.achatsMoisPrecedent));
  });

  /** Bilan de la période choisie : ventes, achats, gain net et marge (gain / ventes). */
  readonly bilan = computed(() => {
    const d = this.data();
    if (!d) return null;
    const p = this.periode();
    const ventes = p === 'mois' ? d.chiffreAffairesMois : p === 'annee' ? d.ventesAnnee : d.ventesTotal;
    const achats = p === 'mois' ? d.achatsMois : p === 'annee' ? d.achatsAnnee : d.achatsTotal;
    const gain = arrondi3(ventes - achats);
    return {
      ventes,
      achats,
      gain,
      marge: ventes > 0 ? (gain / ventes) * 100 : null,
      // Part des achats dans les ventes (barre : achats | gain)
      partAchats: ventes > 0 ? Math.min(achats / ventes, 1) * 100 : achats > 0 ? 100 : 0,
    };
  });

  readonly total30Jours = computed(() => arrondi3(this.data()?.ventes30Jours.reduce((s, p) => s + p.valeur, 0) ?? 0));
  readonly totalAchats30 = computed(() => arrondi3(this.data()?.achats30Jours?.reduce((s, p) => s + p.valeur, 0) ?? 0));

  private readonly appCouleur = inject(ApplicationService);

  private readonly modulesFaceId = inject(ApplicationService);
  private readonly visagesVerifies = inject(VisageService);

  constructor() {
    // Sceau « Face ID vérifié » sur les photos (module Face ID actif)
    if (this.modulesFaceId.moduleActif('FACEID')) this.visagesVerifies.chargerVerifies();
    this.charger();
    effect(() => {
      const d = this.data();
      const ca = this.canvasCa();
      THEME(); // redessiné quand on passe en mode clair / sombre
      this.appCouleur.couleur(); // … et quand la couleur de l'application change
      if (d && ca) this.dessiner(d, ca.nativeElement);
    });
  }

  charger(): void {
    this.chargement.set(true);
    const maintenant = new Date();
    const mois = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}`;
    // Charges et casses : seulement si leurs modules sont actifs
    if (this.appCouleur.moduleActif('CHARGES')) {
      this.chargeService.mois(mois).subscribe({ next: (c) => this.chargesMois.set(c), error: () => this.chargesMois.set(null) });
    } else this.chargesMois.set(null);
    if (this.appCouleur.moduleActif('STOCK')) {
      this.stockService
        .mouvements({ type: 'SORTIE_CASSE', du: `${mois}-01`, size: 200 })
        .subscribe({ next: (p) => this.casses.set(p.content), error: () => this.casses.set([]) });
    } else this.casses.set([]);
    this.service.indicateurs().subscribe({
      next: (d) => {
        this.data.set(d);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  dt(v: number): string {
    return FORMAT_DT.format(v);
  }

  pct(v: number): string {
    return FORMAT_PCT.format(Math.abs(v));
  }

  /** Montant arrondi au dinar avec son signe : « −20 » (ou « +20 » si plus = true). */
  signe(v: number, plus = false): string {
    const n = FORMAT_DT.format(Math.abs(v));
    return v < 0 ? `−${n}` : plus && v > 0 ? `+${n}` : n;
  }

  ngOnDestroy(): void {
    this.charts.forEach((c) => c.destroy());
  }

  /** Barres simples : ventes (couleur principale de l'application) et achats (gris), jour par jour. */
  private dessiner(d: Dashboard, ca: HTMLCanvasElement): void {
    this.charts.forEach((c) => c.destroy());
    Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
    // Couleurs neutres du mode courant (clair / sombre)
    Chart.defaults.color = couleurTheme('--bc-muted');

    this.charts = [
      new Chart(ca, {
        type: 'bar',
        data: {
          labels: d.ventes30Jours.map((p) => new Date(p.label).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short' })),
          datasets: [
            {
              label: t('Ventes'),
              data: d.ventes30Jours.map((p) => p.valeur),
              backgroundColor: couleurCourante(),
              hoverBackgroundColor: couleurCourante('--bc-accent-hover'),
              maxBarThickness: 12,
              borderRadius: 3,
            },
            {
              label: t('Achats'),
              data: (d.achats30Jours ?? []).map((p) => p.valeur),
              backgroundColor: couleurTheme('--bc-chart-neutre'),
              hoverBackgroundColor: couleurTheme('--bc-muted-2'),
              maxBarThickness: 12,
              borderRadius: 3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1f1f1f',
              borderColor: couleurTheme('--bc-border'),
              borderWidth: 1,
              padding: 10,
              callbacks: { label: (c) => ` ${c.dataset.label} : ${montant(Number(c.raw))}` },
            },
          },
          scales: {
            x: { grid: { display: false }, border: { color: couleurTheme('--bc-border') }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
            y: {
              border: { display: false },
              grid: { color: couleurTheme('--bc-border-2') },
              ticks: { maxTicksLimit: 5, callback: (v) => FORMAT_DT.format(Number(v)) },
            },
          },
        },
      }),
    ];
  }
}
