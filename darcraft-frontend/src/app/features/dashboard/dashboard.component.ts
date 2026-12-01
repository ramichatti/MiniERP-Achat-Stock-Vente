import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { arrondi3 } from '../../core/utils';
import { Dashboard } from '../../core/models';
import { DashboardService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { TndPipe } from '../../shared/tnd.pipe';
import { LOCALE, t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

Chart.register(...registerables);

const COULEURS = ['#00777f', '#c8693d', '#2f8f4e', '#e4a11b', '#6b4fa3', '#0078d4', '#d13438', '#8a6d4b'];
const FORMAT_DT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const FORMAT_DT3 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const FORMAT_PCT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

type Periode = 'mois' | 'annee' | 'total';

/** Tableau de bord du gérant : ventes, achats, gain net (ventes - achats), stock et activité. */
@Component({
  selector: 'dc-dashboard',
  imports: [TPipe, RouterLink, DatePipe, TndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnDestroy {
  private readonly service = inject(DashboardService);
  readonly auth = inject(AuthService);

  readonly data = signal<Dashboard | null>(null);
  readonly chargement = signal(true);
  readonly insight = signal(0);

  /** Période du bilan (gain net). */
  readonly periode = signal<Periode>('mois');
  readonly periodes: { id: Periode; libelle: string }[] = [
    { id: 'mois', libelle: t('Ce mois') },
    { id: 'annee', libelle: t('Cette année') },
    { id: 'total', libelle: t('Depuis le début') },
  ];

  private readonly canvasCa = viewChild<ElementRef<HTMLCanvasElement>>('chartCa');
  private readonly canvasCat = viewChild<ElementRef<HTMLCanvasElement>>('chartCategories');
  /** Graphiques affichés (barres + ligne, anneau) : détruits avant d'être redessinés. */
  private charts: { destroy(): void }[] = [];
  private readonly minuterie = setInterval(() => {
    const n = this.insights().length;
    if (n) this.insight.set((this.insight() + 1) % n);
  }, 7000);

  readonly salutation = (() => {
    const h = new Date().getHours();
    return t(h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir');
  })();

  readonly aujourdhui = new Date();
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

  /** Phrases du bandeau d'accueil. */
  readonly insights = computed<string[]>(() => {
    const d = this.data();
    if (!d) return [];
    const l: string[] = [];
    l.push(t('Aujourd’hui : {n} vente(s) pour {montant} DT de chiffre d’affaires.', { n: d.ventesJour, montant: FORMAT_DT3.format(d.chiffreAffairesJour) }));
    const evo = this.evolution();
    l.push(
      evo === null
        ? t('Le chiffre d’affaires du mois atteint {montant} DT.', { montant: FORMAT_DT.format(d.chiffreAffairesMois) })
        : t('Le chiffre d’affaires du mois atteint {montant} DT ({evo} % par rapport à {mois}).', {
            montant: FORMAT_DT.format(d.chiffreAffairesMois),
            evo: (evo >= 0 ? '+' : '') + FORMAT_PCT.format(evo),
            mois: this.moisPrecedent,
          }),
    );
    l.push(t('Gain net du mois (ventes − achats) : {montant} DT.', { montant: this.signe(this.gainMois()) }));
    if (d.topProduits[0]) l.push(t('Meilleure vente des 30 derniers jours : « {article} » ({n} vendus).', { article: d.topProduits[0].designation, n: d.topProduits[0].quantite }));
    l.push(t('Ce mois-ci, le stock a reçu {entrees} pièce(s) par les achats et en a sorti {sorties} par les ventes.', { entrees: d.entreesMois, sorties: d.sortiesMois }));
    if (d.produitsEnRupture) l.push(t('{n} article(s) en rupture de stock : à racheter.', { n: d.produitsEnRupture }));
    return l;
  });

  readonly total30Jours = computed(() => arrondi3(this.data()?.ventes30Jours.reduce((s, p) => s + p.valeur, 0) ?? 0));
  readonly totalAchats30 = computed(() => arrondi3(this.data()?.achats30Jours?.reduce((s, p) => s + p.valeur, 0) ?? 0));
  readonly gain30 = computed(() => arrondi3(this.total30Jours() - this.totalAchats30()));

  /** Courbe miniature du CA (30 jours) pour la carte « Chiffre d'affaires du mois ». */
  readonly sparkline = computed(() => {
    const valeurs = this.data()?.ventes30Jours.map((p) => p.valeur) ?? [];
    if (valeurs.length < 2) return { ligne: '', aire: '' };
    const max = Math.max(...valeurs, 1);
    const pas = 120 / (valeurs.length - 1);
    const points = valeurs.map((v, i) => `${(i * pas).toFixed(1)},${(30 - (v / max) * 26).toFixed(1)}`);
    return { ligne: `M${points.join(' L')}`, aire: `M0,32 L${points.join(' L')} L120,32 Z` };
  });

  readonly categories = computed(() => {
    const serie = this.data()?.ventesParCategorie ?? [];
    const total = serie.reduce((s, c) => s + c.valeur, 0) || 1;
    return serie.map((c, i) => ({ ...c, pct: (c.valeur / total) * 100, couleur: COULEURS[i % COULEURS.length] }));
  });
  readonly totalCategories = computed(() => this.categories().reduce((s, c) => s + c.valeur, 0));

  readonly maxTop = computed(() => Math.max(...(this.data()?.topProduits.map((p) => p.montant) ?? [1]), 1));

  constructor() {
    this.charger();
    effect(() => {
      const d = this.data();
      const ca = this.canvasCa();
      const cat = this.canvasCat();
      if (d && ca && cat) this.dessiner(d, ca.nativeElement, cat.nativeElement);
    });
  }

  charger(): void {
    this.chargement.set(true);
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
    clearInterval(this.minuterie);
    this.charts.forEach((c) => c.destroy());
  }

  private dessiner(d: Dashboard, ca: HTMLCanvasElement, cat: HTMLCanvasElement): void {
    this.charts.forEach((c) => c.destroy());
    Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
    Chart.defaults.color = '#605e5c';

    const ctx = ca.getContext('2d')!;
    const degrade = ctx.createLinearGradient(0, 0, 0, 280);
    degrade.addColorStop(0, '#00949e');
    degrade.addColorStop(1, '#00777f');
    const ventes = d.ventes30Jours.map((p) => p.valeur);
    const achats = (d.achats30Jours ?? []).map((p) => p.valeur);
    // Gain net cumulé jour après jour sur les 30 jours : somme(ventes - achats)
    let cumul = 0;
    const gainCumule = ventes.map((v, i) => (cumul = arrondi3(cumul + v - (achats[i] ?? 0))));

    this.charts = [
      new Chart<'bar' | 'line', number[], string>(ca, {
        type: 'bar',
        data: {
          labels: d.ventes30Jours.map((p) => new Date(p.label).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short' })),
          datasets: [
            {
              type: 'line',
              label: t('Gain net cumulé'),
              data: gainCumule,
              borderColor: '#2f8f4e',
              backgroundColor: '#2f8f4e',
              borderWidth: 2,
              pointRadius: 0,
              pointHoverRadius: 4,
              tension: 0.3,
              order: 0,
            },
            {
              type: 'bar',
              label: t('Ventes'),
              data: ventes,
              backgroundColor: degrade,
              hoverBackgroundColor: '#005c63',
              borderRadius: 4,
              maxBarThickness: 14,
              order: 1,
            },
            {
              type: 'bar',
              label: t('Achats'),
              data: achats,
              backgroundColor: '#c8693d',
              hoverBackgroundColor: '#a4502a',
              borderRadius: 4,
              maxBarThickness: 14,
              order: 1,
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
              padding: 10,
              callbacks: { label: (c) => ` ${c.dataset.label} : ${FORMAT_DT3.format(Number(c.raw))} DT` },
            },
          },
          scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
            y: {
              border: { display: false },
              grid: { color: '#f0efee' },
              ticks: { maxTicksLimit: 6, callback: (v) => FORMAT_DT.format(Number(v)) },
            },
          },
        },
      }),
      new Chart(cat, {
        type: 'doughnut',
        data: {
          labels: d.ventesParCategorie.map((s) => s.label),
          datasets: [
            {
              data: d.ventesParCategorie.map((s) => s.valeur),
              backgroundColor: COULEURS,
              borderColor: '#fff',
              borderWidth: 3,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1f1f1f',
              padding: 10,
              callbacks: { label: (c) => ` ${c.label} : ${FORMAT_DT.format(Number(c.raw))} DT` },
            },
          },
        },
      }),
    ];
  }
}
