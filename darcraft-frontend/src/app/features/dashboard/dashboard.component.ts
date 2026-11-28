import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { Dashboard } from '../../core/models';
import { DashboardService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { CueComponent, StyleCue } from '../../shared/bc.components';
import { TndPipe } from '../../shared/tnd.pipe';

Chart.register(...registerables);

const COULEURS = ['#00777f', '#c8693d', '#107c10', '#e4a11b', '#5c2e91', '#0078d4', '#d13438', '#8a6d4b'];
const FORMAT_DT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const FORMAT_DT3 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Role Center « Gérant de boutique » façon Business Central. */
@Component({
  selector: 'dc-dashboard',
  imports: [RouterLink, DatePipe, TndPipe, CueComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnDestroy {
  private readonly service = inject(DashboardService);
  readonly auth = inject(AuthService);

  readonly data = signal<Dashboard | null>(null);
  readonly chargement = signal(true);
  readonly insight = signal(0);
  readonly menuNouveau = signal(false);

  private readonly canvasCa = viewChild<ElementRef<HTMLCanvasElement>>('chartCa');
  private readonly canvasCat = viewChild<ElementRef<HTMLCanvasElement>>('chartCategories');
  private charts: Chart[] = [];
  private readonly minuterie = setInterval(() => {
    const n = this.insights().length;
    if (n) this.insight.set((this.insight() + 1) % n);
  }, 7000);

  readonly salutation = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  })();

  readonly evolution = computed(() => {
    const d = this.data();
    if (!d || !d.chiffreAffairesMoisPrecedent) return null;
    return ((d.chiffreAffairesMois - d.chiffreAffairesMoisPrecedent) / d.chiffreAffairesMoisPrecedent) * 100;
  });

  /** Phrases du « headline » (actualités du jour). */
  readonly insights = computed<string[]>(() => {
    const d = this.data();
    if (!d) return [];
    const l: string[] = [];
    l.push(`Aujourd’hui, ${d.ventesJour} vente(s) pour ${FORMAT_DT3.format(d.chiffreAffairesJour)} DT de chiffre d’affaires.`);
    const evo = this.evolution();
    l.push(
      evo === null
        ? `Le chiffre d’affaires du mois atteint ${FORMAT_DT.format(d.chiffreAffairesMois)} DT.`
        : `Le chiffre d’affaires du mois atteint ${FORMAT_DT.format(d.chiffreAffairesMois)} DT (${evo >= 0 ? '+' : ''}${evo.toFixed(1)} % par rapport au mois précédent).`,
    );
    if (d.topProduits[0]) l.push(`Meilleure vente des 30 derniers jours : « ${d.topProduits[0].designation} » (${d.topProduits[0].quantite} vendus).`);
    if (d.produitsEnAlerte) l.push(`${d.produitsEnAlerte} article(s) sont sous le seuil de réapprovisionnement, dont ${d.produitsEnRupture} en rupture.`);
    if (d.nombreAchatsMois) l.push(`Ce mois-ci, ${d.nombreAchatsMois} achat(s) fournisseur pour ${FORMAT_DT.format(d.achatsMois)} DT.`);
    return l;
  });

  readonly total30Jours = computed(() => this.data()?.ventes30Jours.reduce((s, p) => s + p.valeur, 0) ?? 0);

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

  styleCompteur(n: number, seuilAmbigu: number, seuilDefavorable: number): StyleCue {
    if (n >= seuilDefavorable) return 'defavorable';
    if (n >= seuilAmbigu) return 'ambigu';
    return 'favorable';
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
    this.charts.forEach((c) => c.destroy());
  }

  private dessiner(d: Dashboard, ca: HTMLCanvasElement, cat: HTMLCanvasElement): void {
    this.charts.forEach((c) => c.destroy());
    Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
    Chart.defaults.color = '#605e5c';

    this.charts = [
      new Chart(ca, {
        type: 'bar',
        data: {
          labels: d.ventes30Jours.map((p) => new Date(p.label).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })),
          datasets: [
            {
              label: 'Chiffre d’affaires TTC',
              data: d.ventes30Jours.map((p) => p.valeur),
              backgroundColor: '#00777f',
              hoverBackgroundColor: '#005c63',
              borderRadius: 1,
              maxBarThickness: 22,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (c) => ` ${FORMAT_DT3.format(Number(c.raw))} DT` } },
          },
          scales: {
            x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
            y: { beginAtZero: true, grid: { color: '#edebe9' }, ticks: { callback: (v) => FORMAT_DT.format(Number(v)) } },
          },
        },
      }),
      new Chart(cat, {
        type: 'doughnut',
        data: {
          labels: d.ventesParCategorie.map((s) => s.label),
          datasets: [{ data: d.ventesParCategorie.map((s) => s.valeur), backgroundColor: COULEURS, borderColor: '#fff', borderWidth: 2 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: { position: 'right', labels: { boxWidth: 10, boxHeight: 10, padding: 8, font: { size: 12 } } },
            tooltip: { callbacks: { label: (c) => ` ${c.label} : ${FORMAT_DT.format(Number(c.raw))} DT` } },
          },
        },
      }),
    ];
  }
}
