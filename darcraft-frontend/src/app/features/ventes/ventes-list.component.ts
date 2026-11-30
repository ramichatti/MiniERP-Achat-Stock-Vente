import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Page, Vente } from '../../core/models';
import { libelleModePaiement } from '../../core/referentiels';
import { VenteService } from '../../core/services/api.services';
import { aujourdhuiIso, debounce } from '../../core/utils';
import { FactboxComponent } from '../../shared/bc.components';
import { PaginatorComponent } from '../../shared/paginator.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

type Periode = 'jour' | '7j' | '30j' | 'tout';

/** Liste des factures de vente (toutes validées). */
@Component({
  selector: 'dc-ventes-list',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, PaginatorComponent, FactboxComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Ventes' | t }}</div>
        <div class="bc-title">
          <h1>{{ 'Factures de vente' | t }}</h1>
          <span class="bc-count">{{ '{n} factures' | t: { n: resultat()?.totalElements ?? 0 } }}</span>
        </div>
      </div>

      <div class="cmdbar">
        <a class="cmd" routerLink="/ventes/nouvelle"><i class="bi bi-plus-lg"></i> {{ 'Nouvelle vente' | t }}</a>
        <button class="cmd" [disabled]="!selection()" (click)="ouvrir(selection()!)"><i class="bi bi-eye"></i> {{ 'Afficher' | t }}</button>
        <span class="cmd-sep"></span>
        <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
        <div class="cmd-search">
          <i class="bi bi-search"></i>
          <input [placeholder]="'Rechercher (n° de facture, remarque)' | t" [value]="q()" (input)="rechercher($any($event.target).value)" />
        </div>
      </div>

      <div class="views">
        @for (p of periodes; track p.valeur) {
          <button [class.active]="periode() === p.valeur" (click)="changerPeriode(p.valeur)">{{ p.label }}</button>
        }
      </div>

      <div class="filters">
        <span class="lbl">{{ 'Date de vente du' | t }}</span>
        <input class="input" type="date" style="min-width: 0; width: 150px" [value]="du() ?? ''" (change)="dates($any($event.target).value, au())" />
        <span class="lbl">{{ 'au' | t }}</span>
        <input class="input" type="date" style="min-width: 0; width: 150px" [value]="au() ?? ''" (change)="dates(du(), $any($event.target).value)" />
        <span class="ms-auto lbl">{{ 'Total de la page :' | t }} <strong style="color: var(--bc-text)">{{ totalPage() | tnd }}</strong></span>
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-body">
        <div class="bc-main">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>{{ 'N°' | t }}</th>
                  <th>{{ 'Date' | t }}</th>
                  <th>{{ 'Vendeur' | t }}</th>
                  <th>{{ 'Mode de paiement' | t }}</th>
                  <th class="num">{{ 'Articles' | t }}</th>
                  <th class="num">{{ 'Réductions' | t }}</th>
                  <th class="num">{{ 'Montant total' | t }}</th>
                </tr>
              </thead>
              <tbody>
                @for (v of resultat()?.content ?? []; track v.id) {
                  <tr [class.selected]="selection()?.id === v.id" (click)="selectionner(v)" (dblclick)="ouvrir(v)">
                    <td><a class="mono" [routerLink]="['/ventes', v.id]" (click)="$event.stopPropagation()">{{ v.numero }}</a></td>
                    <td class="nowrap">{{ v.dateVente | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>{{ v.vendeur }}</td>
                    <td>{{ mode(v) }}</td>
                    <td class="num">{{ v.nombreArticles }}</td>
                    <td class="num text-muted">{{ v.totalRemise > 0 ? (v.totalRemise | tnd: false) : '' }}</td>
                    <td class="num fw-600">{{ v.totalTTC | tnd: false }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="7"><div class="empty"><i class="bi bi-receipt"></i>{{ 'Aucune vente sur cette période' | t }}</div></td></tr>
                }
              </tbody>
            </table>
          </div>
          <dc-paginator [page]="page()" [pages]="resultat()?.totalPages ?? 0" [total]="resultat()?.totalElements ?? 0" [taille]="taille" libelle="factures" (pageChange)="allerPage($event)" />
        </div>

        <aside class="factbox-pane">
          <dc-factbox titre="Détails de la vente">
            @if (detail(); as v) {
              <div class="fb-row"><span>{{ 'N°' | t }}</span><span class="mono">{{ v.numero }}</span></div>
              <div class="fb-row"><span>{{ 'Date' | t }}</span><span>{{ v.dateVente | date: 'dd/MM/yyyy HH:mm' }}</span></div>
              <div class="fb-row"><span>{{ 'Vendeur' | t }}</span><span>{{ v.vendeur }}</span></div>
              <div class="fb-row"><span>{{ 'Paiement' | t }}</span><span>{{ mode(v) }}</span></div>
            } @else {
              <div class="fb-empty">{{ 'Sélectionnez une vente.' | t }}</div>
            }
          </dc-factbox>
          @if (detail(); as v) {
            <dc-factbox titre="Lignes">
              @for (l of v.lignes; track l.id) {
                <div class="fb-row">
                  <span>{{ l.quantite }} × {{ l.designation }}@if (l.reduction > 0) { <span class="text-success"> (−{{ l.reduction | tnd: false }})</span> }</span>
                  <span>{{ l.montantLigne | tnd: false }}</span>
                </div>
              }
            </dc-factbox>
            <dc-factbox titre="Total">
              @if (v.totalRemise > 0) { <div class="fb-row"><span>{{ 'Réductions' | t }}</span><span>−{{ v.totalRemise | tnd }}</span></div> }
              <div class="fb-row"><span>{{ 'Montant total' | t }}</span><span class="fb-big">{{ v.totalTTC | tnd }}</span></div>
            </dc-factbox>
          }
        </aside>
      </div>
    </div>
  `,
})
export class VentesListComponent {
  private readonly service = inject(VenteService);
  private readonly router = inject(Router);

  /** Paramètres d'URL : ?periode=jour, ?q=FAC-… */
  readonly periodeParam = input<string | undefined>(undefined, { alias: 'periode' });
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });

  readonly periodes: { valeur: Periode; label: string }[] = [
    { valeur: 'tout', label: t('Toutes les ventes') },
    { valeur: 'jour', label: t('Aujourd’hui') },
    { valeur: '7j', label: t('7 derniers jours') },
    { valeur: '30j', label: t('30 derniers jours') },
  ];

  readonly resultat = signal<Page<Vente> | null>(null);
  readonly chargement = signal(false);
  readonly selection = signal<Vente | null>(null);
  readonly detail = signal<Vente | null>(null);
  readonly q = signal('');
  readonly periode = signal<Periode | null>('tout');
  readonly du = signal<string | null>(null);
  readonly au = signal<string | null>(null);
  readonly page = signal(0);
  readonly taille = 15;

  readonly totalPage = computed(() => (this.resultat()?.content ?? []).reduce((s, v) => s + v.totalTTC, 0));

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  constructor() {
    effect(() => {
      const periode = this.periodeParam() as Periode | undefined;
      const q = this.qParam() ?? '';
      untracked(() => {
        this.q.set(q);
        this.appliquerPeriode(periode ?? 'tout');
        this.page.set(0);
        this.charger();
      });
    });
  }

  charger(): void {
    this.chargement.set(true);
    this.service
      .rechercher({ q: this.q(), du: this.du(), au: this.au(), page: this.page(), size: this.taille })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.selectionner(r.content.find((v) => v.id === this.selection()?.id) ?? r.content[0] ?? null);
          this.chargement.set(false);
        },
        error: () => this.chargement.set(false),
      });
  }

  selectionner(v: Vente | null): void {
    this.selection.set(v);
    if (!v) {
      this.detail.set(null);
      return;
    }
    if (this.detail()?.id === v.id) return;
    this.service.trouver(v.id).subscribe((d) => {
      if (this.selection()?.id === d.id) this.detail.set(d);
    });
  }

  mode(v: Vente): string {
    return libelleModePaiement(v.modePaiement);
  }

  rechercher(v: string): void {
    this.q.set(v);
    this.rechercheDifferee();
  }

  changerPeriode(p: Periode): void {
    this.appliquerPeriode(p);
    this.page.set(0);
    this.charger();
  }

  dates(du: string | null, au: string | null): void {
    this.periode.set(null);
    this.du.set(du || null);
    this.au.set(au || null);
    this.page.set(0);
    this.charger();
  }

  private appliquerPeriode(p: Periode): void {
    this.periode.set(p);
    const jours = p === 'jour' ? 0 : p === '7j' ? 6 : p === '30j' ? 29 : null;
    this.du.set(jours === null ? null : aujourdhuiIso(-jours));
    this.au.set(jours === null ? null : aujourdhuiIso());
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.charger();
  }

  ouvrir(v: Vente): void {
    this.router.navigate(['/ventes', v.id]);
  }
}
