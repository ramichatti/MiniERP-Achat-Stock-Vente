import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommandeAchat, Fournisseur, Page } from '../../core/models';
import { AchatService, FournisseurService } from '../../core/services/api.services';
import { aujourdhuiIso, debounce } from '../../core/utils';
import { FactboxComponent } from '../../shared/bc.components';
import { PaginatorComponent } from '../../shared/paginator.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

type Periode = 'jour' | '7j' | '30j' | 'mois' | 'tout';

/** Liste des factures d'achat (toutes réceptionnées : entrées en stock à l'enregistrement). */
@Component({
  selector: 'dc-achats-list',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, PaginatorComponent, FactboxComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Achats' | t }}</div>
        <div class="bc-title">
          <h1>{{ 'Factures d’achat' | t }}</h1>
          <span class="bc-count">{{ '{n} factures' | t: { n: resultat()?.totalElements ?? 0 } }}</span>
        </div>
      </div>

      <div class="cmdbar">
        <a class="cmd" routerLink="/achats/nouveau" [queryParams]="fournisseurId() ? { fournisseur: fournisseurId() } : {}"><i class="bi bi-plus-lg"></i> {{ 'Nouvel achat' | t }}</a>
        <button class="cmd" [disabled]="!selection()" (click)="ouvrir(selection()!)"><i class="bi bi-eye"></i> {{ 'Afficher' | t }}</button>
        <span class="cmd-sep"></span>
        <a class="cmd" routerLink="/fournisseurs"><i class="bi bi-building"></i> {{ 'Fournisseurs' | t }}</a>
        <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
        <div class="cmd-search">
          <i class="bi bi-search"></i>
          <input [placeholder]="'Rechercher (n°, fournisseur, remarque)' | t" [value]="q()" (input)="rechercher($any($event.target).value)" />
        </div>
      </div>

      <div class="views">
        @for (p of periodes; track p.valeur) {
          <button [class.active]="periode() === p.valeur" (click)="changerPeriode(p.valeur)">{{ p.label }}</button>
        }
      </div>

      <div class="filters">
        <span class="lbl">{{ 'Fournisseur' | t }}</span>
        <select class="input" (change)="changerFournisseur(+$any($event.target).value || null)">
          <option value="">{{ 'Tous' | t }}</option>
          @for (f of fournisseurs(); track f.id) {
            <option [value]="f.id" [selected]="f.id === fournisseurId()">{{ f.raisonSociale }}</option>
          }
        </select>
        <span class="lbl">{{ 'Date d’achat du' | t }}</span>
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
                  <th>{{ 'Date d’achat' | t }}</th>
                  <th>{{ 'N° fournisseur' | t }}</th>
                  <th>{{ 'Nom du fournisseur' | t }}</th>
                  <th>{{ 'Saisi par' | t }}</th>
                  <th class="num">{{ 'Articles' | t }}</th>
                  <th class="num">{{ 'Réductions' | t }}</th>
                  <th class="num">{{ 'Montant total' | t }}</th>
                </tr>
              </thead>
              <tbody>
                @for (c of resultat()?.content ?? []; track c.id) {
                  <tr [class.selected]="selection()?.id === c.id" (click)="selectionner(c)" (dblclick)="ouvrir(c)">
                    <td><a class="mono" [routerLink]="['/achats', c.id]" (click)="$event.stopPropagation()">{{ c.numero }}</a></td>
                    <td class="nowrap">{{ c.dateAchat | date: 'dd/MM/yyyy' }}</td>
                    <td class="mono">{{ c.fournisseurCode }}</td>
                    <td>{{ c.fournisseurNom }}</td>
                    <td>{{ c.creePar }}</td>
                    <td class="num">{{ c.nombreArticles }}</td>
                    <td class="num text-muted">{{ c.totalRemise > 0 ? (c.totalRemise | tnd: false) : '' }}</td>
                    <td class="num fw-600">{{ c.montantTotal | tnd: false }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="8"><div class="empty"><i class="bi bi-cart"></i>{{ 'Aucun achat sur cette période' | t }}</div></td></tr>
                }
              </tbody>
            </table>
          </div>
          <dc-paginator [page]="page()" [pages]="resultat()?.totalPages ?? 0" [total]="resultat()?.totalElements ?? 0" [taille]="taille" libelle="factures" (pageChange)="allerPage($event)" />
        </div>

        <aside class="factbox-pane">
          <dc-factbox titre="Détails fournisseur">
            @if (detail(); as c) {
              <div class="fb-row"><span>{{ 'N°' | t }}</span><span class="mono">{{ c.fournisseurCode }}</span></div>
              <div class="fb-row"><span>{{ 'Nom' | t }}</span><span>{{ c.fournisseurNom }}</span></div>
              @if (c.fournisseurMatricule) { <div class="fb-row"><span>{{ 'Matricule fiscal' | t }}</span><span class="mono">{{ c.fournisseurMatricule }}</span></div> }
              @if (c.fournisseurTelephone) { <div class="fb-row"><span>{{ 'Téléphone' | t }}</span><span>{{ c.fournisseurTelephone }}</span></div> }
              @if (c.fournisseurAdresse) { <div class="fb-row"><span>{{ 'Adresse' | t }}</span><span>{{ c.fournisseurAdresse }}</span></div> }
            } @else {
              <div class="fb-empty">{{ 'Sélectionnez un achat.' | t }}</div>
            }
          </dc-factbox>
          @if (detail(); as c) {
            <dc-factbox titre="Lignes">
              @for (l of c.lignes; track l.id) {
                <div class="fb-row">
                  <span>{{ l.quantite }} × {{ l.produitDesignation }}@if (l.reduction > 0) { <span class="text-success"> (−{{ l.reduction | tnd: false }})</span> }</span>
                  <span>{{ l.montantLigne | tnd: false }}</span>
                </div>
              }
            </dc-factbox>
            <dc-factbox titre="Total">
              @if (c.totalRemise > 0) { <div class="fb-row"><span>{{ 'Réductions' | t }}</span><span>−{{ c.totalRemise | tnd }}</span></div> }
              <div class="fb-row"><span>{{ 'Montant total' | t }}</span><span class="fb-big">{{ c.montantTotal | tnd }}</span></div>
              <div class="fb-row"><span>{{ 'Entré en stock le' | t }}</span><span>{{ c.dateReception | date: 'dd/MM/yyyy HH:mm' }}</span></div>
            </dc-factbox>
          }
        </aside>
      </div>
    </div>
  `,
})
export class AchatsListComponent {
  private readonly service = inject(AchatService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly router = inject(Router);

  /** Paramètres d'URL : ?periode=jour, ?q=ACH-…, ?fournisseur=ID */
  readonly periodeParam = input<string | undefined>(undefined, { alias: 'periode' });
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });
  readonly fournisseurParam = input<string | undefined>(undefined, { alias: 'fournisseur' });

  readonly periodes: { valeur: Periode; label: string }[] = [
    { valeur: 'tout', label: t('Tous les achats') },
    { valeur: 'jour', label: t('Aujourd’hui') },
    { valeur: '7j', label: t('7 derniers jours') },
    { valeur: '30j', label: t('30 derniers jours') },
    { valeur: 'mois', label: t('Ce mois-ci') },
  ];

  readonly resultat = signal<Page<CommandeAchat> | null>(null);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly chargement = signal(false);
  readonly selection = signal<CommandeAchat | null>(null);
  readonly detail = signal<CommandeAchat | null>(null);
  readonly q = signal('');
  readonly periode = signal<Periode | null>('tout');
  readonly du = signal<string | null>(null);
  readonly au = signal<string | null>(null);
  readonly fournisseurId = signal<number | null>(null);
  readonly page = signal(0);
  readonly taille = 15;

  readonly totalPage = computed(() => (this.resultat()?.content ?? []).reduce((s, c) => s + c.montantTotal, 0));

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  constructor() {
    this.fournisseurService.lister().subscribe((l) => this.fournisseurs.set(l));
    effect(() => {
      const periode = this.periodeParam() as Periode | undefined;
      const q = this.qParam() ?? '';
      const f = Number(this.fournisseurParam()) || null;
      untracked(() => {
        this.q.set(q);
        this.fournisseurId.set(f);
        this.appliquerPeriode(periode ?? 'tout');
        this.page.set(0);
        this.charger();
      });
    });
  }

  charger(): void {
    this.chargement.set(true);
    this.service
      .rechercher({ q: this.q(), fournisseurId: this.fournisseurId(), du: this.du(), au: this.au(), page: this.page(), size: this.taille })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.selectionner(r.content.find((c) => c.id === this.selection()?.id) ?? r.content[0] ?? null);
          this.chargement.set(false);
        },
        error: () => this.chargement.set(false),
      });
  }

  selectionner(c: CommandeAchat | null): void {
    this.selection.set(c);
    if (!c) {
      this.detail.set(null);
      return;
    }
    if (this.detail()?.id === c.id) return;
    this.service.trouver(c.id).subscribe((d) => {
      if (this.selection()?.id === d.id) this.detail.set(d);
    });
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

  changerFournisseur(id: number | null): void {
    this.fournisseurId.set(id);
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
    const jours = p === 'jour' ? 0 : p === '7j' ? 6 : p === '30j' ? 29 : p === 'mois' ? new Date().getDate() - 1 : null;
    this.du.set(jours === null ? null : aujourdhuiIso(-jours));
    this.au.set(jours === null ? null : aujourdhuiIso());
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.charger();
  }

  ouvrir(c: CommandeAchat): void {
    this.router.navigate(['/achats', c.id]);
  }
}
