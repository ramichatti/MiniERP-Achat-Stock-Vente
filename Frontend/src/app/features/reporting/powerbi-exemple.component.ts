import { Component, ElementRef, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { Dashboard } from '../../core/models';
import { DashboardService } from '../../core/services/api.services';
import { montant } from '../../core/devise';
import { THEME, couleurTheme } from '../../core/theme';
import { TPipe } from '../../core/i18n/t.pipe';
import { t } from '../../core/i18n/i18n';

Chart.register(...registerables);

/** Palette par défaut des rapports Power BI. */
const PALETTE = ['#118DFF', '#12239E', '#E66C37', '#6B007B', '#E044A7', '#744EC2', '#D9B300', '#D64550'];

type Page = 'vue' | 'produits' | 'equipe';
type Periode = 'mois' | 'annee' | 'total';

/**
 * Tableau d'exemple « Power BI » (lien exemple:ventes) : rapport de 3 pages présenté comme dans
 * Power BI (segments, cartes, graphiques, onglets de pages), alimenté par les données de l'application.
 * Il montre le résultat attendu sans compte Power BI ; un vrai rapport se branche avec son lien https.
 */
@Component({
  selector: 'dc-powerbi-exemple',
  imports: [TPipe, DatePipe],
  template: `
    <div class="pbi">
      <!-- Barre du rapport, comme dans Power BI Service -->
      <div class="pbi-barre">
        <span class="pbi-logo" aria-hidden="true"><i></i><i></i><i></i></span>
        <strong>{{ 'Analyse des ventes' | t }}</strong>
        <span class="pbi-exemple">{{ 'Exemple' | t }}</span>
        <span class="pbi-maj"><i class="bi bi-arrow-repeat"></i> {{ 'Données actualisées à {heure}' | t: { heure: (maj() | date: 'HH:mm') } }}</span>
      </div>

      <div class="pbi-canevas">
        @if (data(); as d) {
          <!-- Segments (filtres) -->
          <div class="pbi-segments">
            @if (page() === 'vue') {
              <div class="segment">
                <span class="segment-titre">{{ 'Période' | t }}</span>
                <div class="segment-choix">
                  @for (p of periodes; track p.id) {
                    <button type="button" [class.on]="periode() === p.id" (click)="periode.set(p.id)">{{ p.libelle | t }}</button>
                  }
                </div>
              </div>
            } @else if (page() === 'equipe') {
              <div class="segment">
                <span class="segment-titre">{{ 'Période' | t }}</span>
                <div class="segment-choix">
                  <button type="button" [class.on]="periodeEquipe() === 'mois'" (click)="periodeEquipe.set('mois')">{{ 'Ce mois' | t }}</button>
                  <button type="button" [class.on]="periodeEquipe() === 'annee'" (click)="periodeEquipe.set('annee')">{{ 'Cette année' | t }}</button>
                </div>
              </div>
            }
          </div>

          @switch (page()) {
            @case ('vue') {
              <div class="cartes">
                <div class="kpi"><span class="kpi-valeur">{{ abrege(kpi().ventes) }}</span><span class="kpi-titre">{{ 'Chiffre d’affaires' | t }}</span>
                  @if (periode() === 'mois') { <span class="kpi-tendance" [class.baisse]="evolution() < 0">{{ evolution() >= 0 ? '▲' : '▼' }} {{ pct(evolution()) }} % {{ 'vs mois précédent' | t }}</span> }
                </div>
                <div class="kpi"><span class="kpi-valeur">{{ abrege(kpi().achats) }}</span><span class="kpi-titre">{{ 'Achats' | t }}</span></div>
                <div class="kpi"><span class="kpi-valeur" [class.negatif]="kpi().marge < 0">{{ abrege(kpi().marge) }}</span><span class="kpi-titre">{{ 'Marge brute' | t }}</span>
                  <span class="kpi-tendance neutre">{{ pct(kpi().taux) }} % {{ 'des ventes' | t }}</span>
                </div>
                <div class="kpi"><span class="kpi-valeur">{{ abrege(d.panierMoyen) }}</span><span class="kpi-titre">{{ 'Panier moyen' | t }}</span></div>
                <div class="kpi"><span class="kpi-valeur">{{ abrege(d.valeurStock) }}</span><span class="kpi-titre">{{ 'Valeur du stock' | t }}</span></div>
              </div>
              <div class="grille g-vue">
                <div class="visuel large"><h3>{{ 'Ventes et achats par jour' | t }} <small>· {{ '30 derniers jours' | t }}</small></h3><div class="zone"><canvas id="pbi-combo"></canvas></div></div>
                <div class="visuel"><h3>{{ 'Ventes par catégorie' | t }}</h3><div class="zone"><canvas id="pbi-donut"></canvas></div></div>
                <div class="visuel"><h3>{{ 'Top 5 des articles' | t }}</h3><div class="zone"><canvas id="pbi-top"></canvas></div></div>
              </div>
            }
            @case ('produits') {
              <div class="cartes">
                <div class="kpi"><span class="kpi-valeur">{{ d.produitsActifs }}</span><span class="kpi-titre">{{ 'Articles actifs' | t }}</span></div>
                <div class="kpi"><span class="kpi-valeur" [class.negatif]="d.produitsEnRupture > 0">{{ d.produitsEnRupture }}</span><span class="kpi-titre">{{ 'En rupture' | t }}</span></div>
                <div class="kpi"><span class="kpi-valeur">{{ d.fournisseursActifs }}</span><span class="kpi-titre">{{ 'Fournisseurs' | t }}</span></div>
                <div class="kpi"><span class="kpi-valeur">{{ d.sortiesMois }}</span><span class="kpi-titre">{{ 'Pièces vendues ce mois' | t }}</span></div>
              </div>
              <div class="grille g-produits">
                <div class="visuel"><h3>{{ 'Chiffre d’affaires par catégorie' | t }}</h3><div class="zone"><canvas id="pbi-categories"></canvas></div></div>
                <div class="visuel">
                  <h3>{{ 'Meilleures ventes' | t }} <small>· {{ '30 derniers jours' | t }}</small></h3>
                  <table class="matrice">
                    <thead><tr><th>{{ 'Article' | t }}</th><th class="num">{{ 'Qté' | t }}</th><th class="num">{{ 'Montant' | t }}</th></tr></thead>
                    <tbody>
                      @for (p of d.topProduits; track p.produitId) {
                        <tr>
                          <td>{{ p.designation }}</td>
                          <td class="num">{{ p.quantite }}</td>
                          <td class="num barre-cellule"><span class="barre-donnee" [style.width.%]="partTop(p.montant)"></span><span class="barre-texte">{{ m(p.montant) }}</span></td>
                        </tr>
                      } @empty {
                        <tr><td colspan="3" class="vide">{{ 'Aucune vente sur la période' | t }}</td></tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
            @case ('equipe') {
              <div class="grille g-produits">
                <div class="visuel"><h3>{{ 'Chiffre d’affaires par employé' | t }}</h3><div class="zone"><canvas id="pbi-equipe"></canvas></div></div>
                <div class="visuel">
                  <h3>{{ 'Détail par employé' | t }}</h3>
                  <table class="matrice">
                    <thead><tr><th>{{ 'Employé' | t }}</th><th class="num">{{ 'Ventes' | t }}</th><th class="num">{{ 'Panier moyen' | t }}</th><th class="num">{{ 'Montant' | t }}</th></tr></thead>
                    <tbody>
                      @for (e of equipe(); track e.utilisateurId) {
                        <tr>
                          <td>{{ e.nom ?? ('Sans vendeur' | t) }}</td>
                          <td class="num">{{ e.nombreVentes }}</td>
                          <td class="num">{{ m(e.nombreVentes ? e.montant / e.nombreVentes : 0) }}</td>
                          <td class="num">{{ m(e.montant) }}</td>
                        </tr>
                      } @empty {
                        <tr><td colspan="4" class="vide">{{ 'Aucune vente sur la période' | t }}</td></tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
          }
        } @else if (erreur()) {
          <div class="etat"><i class="bi bi-exclamation-triangle"></i> {{ 'Données indisponibles' | t }}</div>
        } @else {
          <div class="etat"><span class="roue"></span></div>
        }
      </div>

      <!-- Onglets de pages, en bas comme dans Power BI -->
      <div class="pbi-pages">
        @for (p of pages; track p.id) {
          <button type="button" [class.on]="page() === p.id" (click)="page.set(p.id)">{{ p.libelle | t }}</button>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .pbi { display: flex; flex-direction: column; height: 100%; background: var(--bc-bg); font-family: 'Segoe UI', system-ui, sans-serif; }
    .pbi-barre {
      display: flex; align-items: center; gap: 10px; flex-shrink: 0; height: 40px; padding: 0 14px;
      background: #252423; color: #fff; font-size: 13.5px;
    }
    .pbi-logo { display: inline-flex; align-items: flex-end; gap: 2px; height: 18px; }
    .pbi-logo i { display: block; width: 4px; border-radius: 1px; background: #f2c811; }
    .pbi-logo i:nth-child(1) { height: 8px; } .pbi-logo i:nth-child(2) { height: 13px; } .pbi-logo i:nth-child(3) { height: 18px; }
    .pbi-exemple { padding: 1px 8px; border-radius: 99px; background: #f2c811; color: #252423; font-size: 11px; font-weight: 700; }
    .pbi-maj { margin-inline-start: auto; color: rgba(255, 255, 255, 0.7); font-size: 12px; }
    .pbi-canevas { flex: 1; min-height: 0; overflow: auto; padding: 14px; }
    .pbi-segments { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
    .segment { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 4px; background: var(--bc-surface); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
    .segment-titre { font-size: 12px; font-weight: 600; color: var(--bc-text-2); }
    .segment-choix { display: flex; gap: 4px; }
    .segment-choix button {
      padding: 4px 12px; border: 1px solid var(--bc-border); border-radius: 2px; background: var(--bc-surface);
      color: var(--bc-text-2); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .segment-choix button.on { border-color: #118dff; background: #118dff; color: #fff; }
    .cartes { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 12px; }
    .kpi {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 96px; padding: 10px;
      border-radius: 4px; background: var(--bc-surface); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); text-align: center;
    }
    .kpi-valeur { font-size: 30px; font-weight: 600; line-height: 1.1; color: var(--bc-text); font-variant-numeric: tabular-nums; }
    .kpi-valeur.negatif { color: #d64550; }
    .kpi-titre { font-size: 12.5px; color: var(--bc-muted); }
    .kpi-tendance { font-size: 11.5px; color: #1aab40; }
    .kpi-tendance.baisse { color: #d64550; }
    .kpi-tendance.neutre { color: var(--bc-muted); }
    .grille { display: grid; gap: 12px; }
    .g-vue { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .g-vue .large { grid-column: 1 / -1; }
    .g-produits { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .visuel { display: flex; flex-direction: column; min-width: 0; padding: 10px 12px; border-radius: 4px; background: var(--bc-surface); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
    .visuel h3 { margin: 0 0 6px; font-size: 13px; font-weight: 600; color: var(--bc-text); }
    .visuel h3 small { font-weight: 400; color: var(--bc-muted); }
    .zone { position: relative; height: 250px; }
    .large .zone { height: 230px; }
    .matrice { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .matrice th { padding: 6px 8px; border-bottom: 2px solid var(--bc-border); text-align: start; font-weight: 600; color: var(--bc-text-2); }
    .matrice td { padding: 6px 8px; border-bottom: 1px solid var(--bc-border-2); color: var(--bc-text); }
    .matrice .num { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .matrice .vide { text-align: center; color: var(--bc-muted); }
    .barre-cellule { position: relative; min-width: 120px; }
    .barre-donnee { position: absolute; inset-block: 5px; inset-inline-end: 8px; max-width: calc(100% - 16px); background: color-mix(in srgb, #118dff 22%, transparent); }
    .barre-texte { position: relative; }
    .pbi-pages {
      display: flex; flex-shrink: 0; gap: 2px; height: 34px; padding: 0 10px; overflow-x: auto;
      border-top: 1px solid var(--bc-border); background: var(--bc-bg-2);
    }
    .pbi-pages button {
      padding: 0 16px; border: 0; border-bottom: 3px solid transparent; background: none; color: var(--bc-text-2);
      font: inherit; font-size: 12.5px; white-space: nowrap; cursor: pointer;
    }
    .pbi-pages button.on { border-bottom-color: #f2c811; background: var(--bc-surface); color: var(--bc-text); font-weight: 600; }
    .etat { display: grid; place-items: center; height: 100%; color: var(--bc-muted); gap: 6px; }
    .roue { width: 30px; height: 30px; border: 3px solid var(--bc-border); border-top-color: #f2c811; border-radius: 50%; animation: tour 0.8s linear infinite; }
    @keyframes tour { to { transform: rotate(360deg); } }
    @media (max-width: 900px) {
      .g-vue, .g-produits { grid-template-columns: minmax(0, 1fr); }
    }
  `,
})
export class PowerBiExempleComponent implements OnDestroy {
  private readonly service = inject(DashboardService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly pages: { id: Page; libelle: string }[] = [
    { id: 'vue', libelle: 'Vue d’ensemble' },
    { id: 'produits', libelle: 'Produits' },
    { id: 'equipe', libelle: 'Équipe' },
  ];
  readonly periodes: { id: Periode; libelle: string }[] = [
    { id: 'mois', libelle: 'Ce mois' },
    { id: 'annee', libelle: 'Cette année' },
    { id: 'total', libelle: 'Depuis le début' },
  ];

  readonly data = signal<Dashboard | null>(null);
  readonly erreur = signal(false);
  readonly maj = signal(new Date());
  readonly page = signal<Page>('vue');
  readonly periode = signal<Periode>('mois');
  readonly periodeEquipe = signal<'mois' | 'annee'>('mois');

  readonly kpi = computed(() => {
    const d = this.data();
    if (!d) return { ventes: 0, achats: 0, marge: 0, taux: 0 };
    const [ventes, achats] =
      this.periode() === 'mois' ? [d.chiffreAffairesMois, d.achatsMois]
        : this.periode() === 'annee' ? [d.ventesAnnee, d.achatsAnnee]
          : [d.ventesTotal, d.achatsTotal];
    const marge = ventes - achats;
    return { ventes, achats, marge, taux: ventes ? (marge / ventes) * 100 : 0 };
  });
  readonly evolution = computed(() => {
    const d = this.data();
    if (!d || !d.chiffreAffairesMoisPrecedent) return 0;
    return ((d.chiffreAffairesMois - d.chiffreAffairesMoisPrecedent) / d.chiffreAffairesMoisPrecedent) * 100;
  });
  readonly equipe = computed(() => {
    const d = this.data();
    return (this.periodeEquipe() === 'mois' ? d?.ventesParEmployeMois : d?.ventesParEmployeAnnee) ?? [];
  });

  private graphiques: Chart[] = [];

  constructor() {
    this.charger();
    effect(() => {
      // Redessine à chaque changement de page, de segment, de données ou de thème
      const d = this.data();
      const page = this.page();
      this.periodeEquipe();
      THEME();
      if (d) setTimeout(() => this.dessiner(d, page));
    });
  }

  charger(): void {
    this.erreur.set(false);
    this.service.indicateurs().subscribe({
      next: (d) => {
        this.data.set(d);
        this.maj.set(new Date());
      },
      error: () => this.erreur.set(true),
    });
  }

  ngOnDestroy(): void {
    this.detruire();
  }

  m(v: number): string {
    return montant(v);
  }

  /** Valeur courte façon Power BI : 12,4 k / 1,2 M. */
  abrege(v: number): string {
    const a = Math.abs(v);
    const f = (x: number, s: string) => `${x.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}${s}`;
    return a >= 1e6 ? f(v / 1e6, ' M') : a >= 1e3 ? f(v / 1e3, ' k') : f(v, '');
  }

  pct(v: number): string {
    return Math.abs(v).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  }

  partTop(v: number): number {
    const max = Math.max(1, ...(this.data()?.topProduits ?? []).map((p) => p.montant));
    return (v / max) * 100;
  }

  private detruire(): void {
    this.graphiques.forEach((g) => g.destroy());
    this.graphiques = [];
  }

  private toile(id: string): HTMLCanvasElement | null {
    return this.hote.nativeElement.querySelector<HTMLCanvasElement>(`#${id}`);
  }

  private dessiner(d: Dashboard, page: Page): void {
    this.detruire();
    Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
    Chart.defaults.color = couleurTheme('--bc-muted');
    const grille = couleurTheme('--bc-border-2');
    const base = { responsive: true, maintainAspectRatio: false, animation: { duration: 400 } } as const;
    const axes = {
      x: { grid: { display: false } },
      y: { grid: { color: grille }, ticks: { callback: (v: string | number) => this.abrege(Number(v)) } },
    };

    if (page === 'vue') {
      const combo = this.toile('pbi-combo');
      if (combo) {
        this.graphiques.push(
          new Chart(combo, {
            data: {
              labels: d.ventes30Jours.map((s) => s.label),
              datasets: [
                { type: 'bar', label: t('Ventes'), data: d.ventes30Jours.map((s) => s.valeur), backgroundColor: PALETTE[0], borderRadius: 2 },
                { type: 'line', label: t('Achats'), data: d.achats30Jours.map((s) => s.valeur), borderColor: PALETTE[2], backgroundColor: PALETTE[2], cubicInterpolationMode: 'monotone', pointRadius: 2 },
              ],
            },
            options: { ...base, scales: axes, plugins: { legend: { position: 'top', align: 'start', labels: { boxWidth: 10 } } } },
          }),
        );
      }
      const donut = this.toile('pbi-donut');
      if (donut) {
        this.graphiques.push(
          new Chart(donut, {
            type: 'doughnut',
            data: {
              labels: d.ventesParCategorie.map((s) => s.label),
              datasets: [{ data: d.ventesParCategorie.map((s) => s.valeur), backgroundColor: PALETTE, borderColor: couleurTheme('--bc-surface'), borderWidth: 2 }],
            },
            options: { ...base, cutout: '62%', plugins: { legend: { position: 'right', labels: { boxWidth: 10 } } } },
          }),
        );
      }
      const top = this.toile('pbi-top');
      if (top) {
        const t5 = d.topProduits.slice(0, 5);
        this.graphiques.push(
          new Chart(top, {
            type: 'bar',
            data: { labels: t5.map((p) => p.designation), datasets: [{ label: t('Montant'), data: t5.map((p) => p.montant), backgroundColor: PALETTE[1], borderRadius: 2 }] },
            options: {
              ...base,
              indexAxis: 'y',
              plugins: { legend: { display: false } },
              scales: { x: { grid: { color: grille }, ticks: { callback: (v: string | number) => this.abrege(Number(v)) } }, y: { grid: { display: false } } },
            },
          }),
        );
      }
    } else if (page === 'produits') {
      const cat = this.toile('pbi-categories');
      if (cat) {
        this.graphiques.push(
          new Chart(cat, {
            type: 'bar',
            data: {
              labels: d.ventesParCategorie.map((s) => s.label),
              datasets: [{ label: t('Montant'), data: d.ventesParCategorie.map((s) => s.valeur), backgroundColor: d.ventesParCategorie.map((_, i) => PALETTE[i % PALETTE.length]), borderRadius: 2 }],
            },
            options: { ...base, plugins: { legend: { display: false } }, scales: axes },
          }),
        );
      }
    } else {
      const eq = this.toile('pbi-equipe');
      if (eq) {
        const liste = this.equipe();
        this.graphiques.push(
          new Chart(eq, {
            type: 'bar',
            data: {
              labels: liste.map((e) => e.nom ?? t('Sans vendeur')),
              datasets: [{ label: t('Montant'), data: liste.map((e) => e.montant), backgroundColor: liste.map((_, i) => PALETTE[i % PALETTE.length]), borderRadius: 2 }],
            },
            options: {
              ...base,
              indexAxis: 'y',
              plugins: { legend: { display: false } },
              scales: { x: { grid: { color: grille }, ticks: { callback: (v: string | number) => this.abrege(Number(v)) } }, y: { grid: { display: false } } },
            },
          }),
        );
      }
    }
  }
}
