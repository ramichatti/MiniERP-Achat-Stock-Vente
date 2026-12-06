import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Fournisseur, Parametres, Produit } from '../../core/models';
import { FournisseurService, ParametresService, StockService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { LogoComponent } from '../../shared/logo.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { TPipe } from '../../core/i18n/t.pipe';
import { FactboxComponent } from '../../shared/bc.components';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';

interface LigneACommander extends Produit {
  aCommander: number;
}

interface GroupeFournisseur {
  fournisseurId: number | null;
  fournisseurNom: string | null;
  articles: LigneACommander[];
  totalPieces: number;
  coutEstime: number;
}

/**
 * Articles à commander : stock au seuil de quantité ou en dessous (rupture comprise),
 * regroupés par fournisseur. L'administrateur ajuste les quantités puis imprime pour chaque
 * fournisseur un bon de commande (« Enregistrer en PDF » dans la fenêtre d'impression) à lui envoyer.
 */
@Component({
  selector: 'dc-a-commander',
  imports: [TPipe, RouterLink, TndPipe, DatePipe, LogoComponent, FactboxComponent, ProduitFactboxComponent],
  styleUrl: '../ventes/document.scss',
  template: `
    <div class="bc-page no-print">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Stock' | t }}</div>
        <div class="bc-title">
          <h1>{{ 'À commander' | t }}</h1>
          <span class="bc-count">{{ '{n} articles' | t: { n: lignes().length } }}</span>
        </div>
      </div>

      <!-- Barre d'actions -->
      <div class="cmdbar">
        <div class="cmd-groupe">
          @if (auth.estAdmin()) {
            <button class="cmd strong" [disabled]="!groupeCourant()?.fournisseurId || !groupeCourant()?.totalPieces" (click)="imprimer(groupeCourant()!)">
              <i class="bi bi-printer"></i> {{ 'Imprimer le bon de commande' | t }}
            </button>
            <button class="cmd" [disabled]="!quantitesModifiees()" (click)="reinitialiser()"><i class="bi bi-arrow-counterclockwise"></i> {{ 'Quantités suggérées' | t }}</button>
            <span class="cmd-sep"></span>
          }
          <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
        </div>
        <div class="cmd-search">
          <i class="bi bi-search"></i>
          <input [placeholder]="'Rechercher' | t" [value]="recherche()" (input)="recherche.set($any($event.target).value)" />
        </div>
      </div>

      <!-- Vues -->
      <div class="views">
        <button [class.active]="filtre() === 'tous'" (click)="filtre.set('tous')">{{ 'Tous' | t }} ({{ articles().length }})</button>
        <button [class.active]="filtre() === 'rupture'" (click)="filtre.set('rupture')">{{ 'En rupture' | t }} ({{ nbRupture() }})</button>
        <button [class.active]="filtre() === 'seuil'" (click)="filtre.set('seuil')">{{ 'Seuil atteint' | t }} ({{ articles().length - nbRupture() }})</button>
      </div>

      <div class="filters">
        <span class="lbl">{{ 'Fournisseur :' | t }}</span>
        <select class="input" [value]="filtreFournisseur()" (change)="filtreFournisseur.set($any($event.target).value)">
          <option value="">{{ 'Tous' | t }}</option>
          @for (g of groupes(); track g.fournisseurId) {
            <option [value]="g.fournisseurId ?? 'aucun'">{{ g.fournisseurNom ?? ('Sans fournisseur' | t) }}</option>
          }
        </select>
        <span class="ms-auto lbl">
          {{ 'Total pièces' | t }} : <strong class="txt">{{ totalPieces() }}</strong>
          @if (auth.estAdmin()) { · {{ 'Coût estimé' | t }} : <strong class="txt">{{ coutTotal() | tnd }}</strong> }
        </span>
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-body">
        <div class="bc-main">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>{{ 'SKU' | t }}</th>
                  <th>{{ 'Nom' | t }}</th>
                  <th class="num">{{ 'Stock' | t }}</th>
                  <th class="num">{{ 'Seuil' | t }}</th>
                  <th class="num">{{ 'Quantité à commander' | t }}</th>
                  <th>{{ 'État' | t }}</th>
                </tr>
              </thead>
              <tbody>
                @for (g of groupesAffiches(); track g.fournisseurId) {
                  <tr class="grp" (click)="selectionner(g.articles[0])">
                    <td colspan="6">
                      <i class="bi bi-building"></i>
                      <strong>{{ g.fournisseurNom ?? ('Sans fournisseur' | t) }}</strong>
                      <span class="text-muted"> · {{ '{n} articles' | t: { n: g.articles.length } }} · {{ '{n} pièce(s) à commander' | t: { n: g.totalPieces } }}</span>
                      @if (!g.fournisseurId) { <span class="text-warning"> · {{ 'Renseignez le fournisseur dans la fiche article' | t }}</span> }
                    </td>
                  </tr>
                  @for (p of g.articles; track p.id) {
                    <tr [class.selected]="selectionId() === p.id" [class.zero]="p.aCommander === 0" (click)="selectionner(p)">
                      <td class="mono"><a routerLink="/produits" [queryParams]="{ q: p.sku }">{{ p.sku }}</a></td>
                      <td>{{ p.designation }}</td>
                      <td class="num"><span class="stock-pill" [class.stock-RUPTURE]="p.quantiteStock <= 0" [class.sous-seuil]="p.quantiteStock > 0">{{ p.quantiteStock }}</span></td>
                      <td class="num text-muted">{{ p.seuilQuantite }}</td>
                      <td class="num">
                        @if (auth.estAdmin()) {
                          <input class="cell-input num qte" type="number" min="0" step="1" [value]="p.aCommander"
                            [attr.aria-label]="'Quantité à commander' | t" (focus)="selectionner(p)"
                            (input)="majQuantite(p.id, +$any($event.target).value)" />
                        } @else {
                          <strong>{{ p.aCommander }}</strong>
                        }
                      </td>
                      <td>
                        @if (p.quantiteStock <= 0) {
                          <span class="badge badge-danger">{{ 'Rupture' | t }}</span>
                        } @else {
                          <span class="badge badge-warning">{{ 'Seuil atteint' | t }}</span>
                        }
                      </td>
                    </tr>
                  }
                } @empty {
                  <tr><td colspan="6">
                    @if (!chargement()) {
                      <div class="empty"><i class="bi bi-clipboard-check"></i>{{ (articles().length ? 'Aucun article ne correspond' : 'Rien à commander : tous les stocks sont au-dessus de leur seuil.') | t }}</div>
                    }
                  </td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Volet FactBox -->
        <aside class="factbox-pane">
          @if (groupeCourant(); as g) {
            @let f = fournisseur(g.fournisseurId);
            <dc-factbox titre="Fournisseur">
              <div class="fb-row"><span>{{ 'Nom' | t }}</span><span>{{ g.fournisseurNom ?? ('Sans fournisseur' | t) }}</span></div>
              @if (f) {
                <div class="fb-row"><span>{{ 'Code' | t }}</span><span class="mono">{{ f.code }}</span></div>
                @if (f.telephone) { <div class="fb-row"><span>{{ 'Téléphone' | t }}</span><span>{{ f.telephone }}</span></div> }
                @if (f.email) { <div class="fb-row"><span>{{ 'Email' | t }}</span><span><a [href]="'mailto:' + f.email">{{ f.email }}</a></span></div> }
                @if (f.ville) { <div class="fb-row"><span>{{ 'Ville' | t }}</span><span>{{ f.ville }}</span></div> }
              }
            </dc-factbox>
            <dc-factbox titre="Bon de commande">
              <div class="fb-row"><span>{{ 'Articles' | t }}</span><span>{{ g.articles.length }}</span></div>
              <div class="fb-row"><span>{{ 'Total pièces' | t }}</span><span>{{ g.totalPieces }}</span></div>
              @if (auth.estAdmin()) {
                <div class="fb-row"><span>{{ 'Coût estimé' | t }}</span><span>{{ g.coutEstime | tnd }}</span></div>
                @if (g.fournisseurId) {
                  <button class="btn btn-primary w-100 mt-2" [disabled]="!g.totalPieces" (click)="imprimer(g)">
                    <i class="bi bi-printer"></i> {{ 'Imprimer le bon de commande' | t }}
                  </button>
                }
              }
            </dc-factbox>
          }
          <dc-produit-factbox [produit]="selection()" />
        </aside>
      </div>
    </div>

    <!-- ================= Bon de commande imprimable (A4) ================= -->
    @if (groupeImprime(); as g) {
      @let f = fournisseur(g.fournisseurId);
      <div class="print-only doc-print">
        <div class="doc-head">
          <div class="emetteur">
            <dc-logo [taille]="64" />
            @if (parametres(); as pa) {
              <div>
                <div class="doc-societe">{{ pa.societe.nom }}</div>
                @if (pa.societe.description) { <div>{{ pa.societe.description | t }}</div> }
                @if (pa.societe.matriculeFiscal) { <div>{{ 'MF' | t }} : {{ pa.societe.matriculeFiscal }}</div> }
                @if (pa.societe.telephone || pa.societe.email) {
                  <div>
                    @if (pa.societe.telephone) { {{ 'Tél.' | t }} {{ pa.societe.telephone }} }
                    @if (pa.societe.telephone && pa.societe.email) { · }
                    {{ pa.societe.email }}
                  </div>
                }
              </div>
            }
          </div>
          <div class="doc-titre">
            <div class="doc-type">{{ 'Bon de commande' | t }}</div>
            <div class="doc-numero">{{ 'N°' | t }} {{ numeroBon(g) }}</div>
            <div>{{ 'Date' | t }} : {{ aujourdhui | date: 'dd/MM/yyyy' }}</div>
          </div>
        </div>

        <div class="doc-parties">
          <div>
            <div class="partie-titre">{{ 'Fournisseur' | t }}</div>
            <div><strong>{{ g.fournisseurNom }}</strong>@if (f) { ({{ f.code }}) }</div>
            @if (f?.matriculeFiscal) { <div>{{ 'MF' | t }} : {{ f!.matriculeFiscal }}</div> }
            @if (f?.adresse || f?.ville) { <div>{{ f!.adresse ?? '' }}{{ f!.adresse && f!.ville ? ', ' : '' }}{{ f!.ville ?? '' }}</div> }
            @if (f?.telephone) { <div>{{ 'Tél.' | t }} {{ f!.telephone }}</div> }
            @if (f?.email) { <div>{{ f!.email }}</div> }
          </div>
        </div>

        <table class="doc-table">
          <thead>
            <tr>
              <th>{{ 'Désignation' | t }}</th><th class="num">{{ 'Quantité' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (p of g.articles; track p.id) {
              @if (p.aCommander > 0) {
                <tr>
                  <td>{{ p.designation }}@if (p.couleur || p.design) { — {{ p.couleur }}{{ p.couleur && p.design ? ' · ' : '' }}{{ p.design }} }</td>
                  <td class="num"><strong>{{ p.aCommander }}</strong></td>
                </tr>
              }
            }
          </tbody>
        </table>

        <div class="doc-bas">
          <div class="lettres">{{ 'Merci de nous livrer les articles ci-dessus et de nous confirmer les prix et le délai de livraison.' | t }}</div>
          <div class="doc-totaux-print">
            <div class="total"><span>{{ 'Total pièces' | t }}</span><span>{{ g.totalPieces }}</span></div>
          </div>
        </div>

        <div class="signatures">
          <div>{{ 'Signature et cachet {nom}' | t: { nom: parametres()?.societe?.nom } }}</div>
          <div>{{ 'Signature et cachet du fournisseur' | t }}</div>
        </div>
      </div>
    }
  `,
  styles: `
    .grp td { background: var(--bc-bg-2); border-top: 1px solid var(--bc-border-2); cursor: pointer; padding-top: 9px; padding-bottom: 9px; }
    .grp i { color: var(--bc-accent); margin-inline-end: 6px; }
    .zero td { color: var(--bc-muted); }
    .qte { width: 80px; }
    .txt { color: var(--bc-text); }
    .w-100 { width: 100%; }
  `,
})
export class ACommanderComponent {
  private readonly stockService = inject(StockService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly parametresService = inject(ParametresService);
  readonly auth = inject(AuthService);
  readonly aujourdhui = new Date();

  readonly articles = signal<Produit[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly parametres = signal<Parametres | null>(null);
  readonly chargement = signal(false);
  /** Quantités saisies par l'administrateur (sinon : quantité suggérée). */
  private readonly quantites = signal<ReadonlyMap<number, number>>(new Map());
  /** Fournisseur dont le bon de commande est en cours d'impression. */
  readonly groupeImprime = signal<GroupeFournisseur | null>(null);

  readonly filtre = signal<'tous' | 'rupture' | 'seuil'>('tous');
  readonly recherche = signal('');
  /** '' = tous ; 'aucun' = sans fournisseur ; sinon id du fournisseur. */
  readonly filtreFournisseur = signal('');
  readonly selectionId = signal<number | null>(null);

  readonly nbRupture = computed(() => this.articles().filter((p) => p.quantiteStock <= 0).length);
  readonly coutTotal = computed(() => this.groupesAffiches().reduce((s, g) => s + g.coutEstime, 0));
  readonly totalPieces = computed(() => this.groupesAffiches().reduce((s, g) => s + g.totalPieces, 0));
  readonly lignes = computed(() => this.groupesAffiches().flatMap((g) => g.articles));
  readonly selection = computed(() => this.lignes().find((p) => p.id === this.selectionId()) ?? null);
  /** Fournisseur de la ligne sélectionnée (sinon le premier affiché) : FactBox et impression. */
  readonly groupeCourant = computed<GroupeFournisseur | null>(() => {
    const groupes = this.groupesAffiches();
    const p = this.selection();
    return (p && groupes.find((g) => g.articles.some((a) => a.id === p.id))) || groupes[0] || null;
  });
  readonly quantitesModifiees = computed(() => this.quantites().size > 0);

  /** Groupes après filtre (rupture / seuil atteint) et recherche (article, SKU, fournisseur). */
  readonly groupesAffiches = computed<GroupeFournisseur[]>(() => {
    const filtre = this.filtre();
    const q = this.recherche().trim().toLowerCase();
    const frs = this.filtreFournisseur();
    return this.groupes()
      .filter((g) => !frs || String(g.fournisseurId ?? 'aucun') === frs)
      .map((g) => {
        const frsCorrespond = !!q && (g.fournisseurNom ?? '').toLowerCase().includes(q);
        const articles = g.articles.filter(
          (p) =>
            (filtre === 'tous' || (filtre === 'rupture' ? p.quantiteStock <= 0 : p.quantiteStock > 0)) &&
            (!q || frsCorrespond || [p.designation, p.sku, p.categorieNom].some((v) => v?.toLowerCase().includes(q))),
        );
        return { ...g, articles };
      })
      .filter((g) => g.articles.length);
  });

  /** Articles regroupés par fournisseur ; « sans fournisseur » en dernier. */
  readonly groupes = computed<GroupeFournisseur[]>(() => {
    const saisies = this.quantites();
    const parFournisseur = new Map<number | null, GroupeFournisseur>();
    for (const p of this.articles()) {
      const cle = p.fournisseurId ?? null;
      let g = parFournisseur.get(cle);
      if (!g) {
        g = { fournisseurId: cle, fournisseurNom: p.fournisseurNom, articles: [], totalPieces: 0, coutEstime: 0 };
        parFournisseur.set(cle, g);
      }
      const aCommander = saisies.get(p.id) ?? this.quantiteSuggeree(p);
      g.articles.push({ ...p, aCommander });
      g.totalPieces += aCommander;
      g.coutEstime += aCommander * p.prixAchatHT;
    }
    return [...parFournisseur.values()].sort((a, b) =>
      a.fournisseurId === null ? 1 : b.fournisseurId === null ? -1 : (a.fournisseurNom ?? '').localeCompare(b.fournisseurNom ?? ''),
    );
  });

  constructor() {
    this.charger();
    this.fournisseurService.lister().subscribe((l) => this.fournisseurs.set(l));
    this.parametresService.parametres().subscribe((p) => this.parametres.set(p));
  }

  charger(): void {
    this.chargement.set(true);
    this.stockService.alertes().subscribe({
      next: (l) => {
        this.articles.set(l);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  /** Quantité pour repasser au-dessus du seuil de quantité (au moins 1). */
  quantiteSuggeree(p: Produit): number {
    return Math.max(p.seuilQuantite - p.quantiteStock + 1, 1);
  }

  majQuantite(id: number, valeur: number): void {
    const m = new Map(this.quantites());
    m.set(id, Math.max(0, Math.floor(valeur) || 0));
    this.quantites.set(m);
  }

  reinitialiser(): void {
    this.quantites.set(new Map());
  }

  selectionner(p: Produit | undefined): void {
    if (p) this.selectionId.set(p.id);
  }

  fournisseur(id: number | null): Fournisseur | undefined {
    return this.fournisseurs().find((f) => f.id === id);
  }

  /** N° du bon : BC-AAAAMMJJ-FRN-0001. */
  numeroBon(g: GroupeFournisseur): string {
    const d = this.aujourdhui;
    const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `BC-${date}-${this.fournisseur(g.fournisseurId)?.code ?? g.fournisseurId}`;
  }

  /** Bon de commande du fournisseur : fenêtre d'impression du navigateur (« Enregistrer en PDF »). */
  imprimer(g: GroupeFournisseur): void {
    this.groupeImprime.set(g);
    setTimeout(() => {
      window.print();
      this.groupeImprime.set(null);
    }, 50);
  }
}
