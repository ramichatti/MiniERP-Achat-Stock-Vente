import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { arrondi3 } from '../core/utils';
import { MouvementStock, Produit } from '../core/models';
import { ProduitService, StockService } from '../core/services/api.services';
import { ToastService } from '../core/services/toast.service';
import { t } from '../core/i18n/i18n';
import { TPipe } from '../core/i18n/t.pipe';
import { ItemLookupComponent } from './item-lookup.component';
import { ModalComponent } from './modal.component';
import { TndPipe } from './tnd.pipe';

/** Motifs proposés en un clic (le texte reste modifiable). */
const MOTIFS_RAPIDES = ['Tombé de l’étagère', 'Fissuré au déballage', 'Abîmé en manipulation', 'Défaut de fabrication'];
/** Icône de chaque motif rapide. */
const ICONES_MOTIFS: Record<string, string> = {
  'Tombé de l’étagère': 'bi-arrow-down-circle',
  'Fissuré au déballage': 'bi-box-seam',
  'Abîmé en manipulation': 'bi-hand-index-thumb',
  'Défaut de fabrication': 'bi-tools',
};

/**
 * « Déclarer une casse » : un article cassé en magasin sort du stock (écriture « Sortie casse »).
 * L'article peut être choisi à l'ouverture (ligne sélectionnée) ou dans la liste de recherche.
 */
@Component({
  selector: 'dc-casse-dialog',
  imports: [TPipe, TndPipe, ModalComponent, ItemLookupComponent],
  template: `
    <dc-modal [ouvert]="ouvert()" titre="Déclarer une casse" (fermer)="fermer.emit()">
      <form id="form-casse" class="casse" (submit)="$event.preventDefault(); valider()" novalidate>
        <div class="casse-info">
          <span class="info-ico"><i class="bi bi-heartbreak-fill"></i></span>
          <span>{{ 'Article cassé en magasin : la quantité sort du stock (écriture « Sortie casse »). Le coût unitaire ne change pas.' | t }}</span>
        </div>

        <!-- 1. Article -->
        <section class="etape">
          <div class="etape-tete"><span class="num" [class.ok]="!!produit()">@if (produit()) { <i class="bi bi-check-lg"></i> } @else { 1 }</span>{{ 'Article' | t }} <span class="req">*</span></div>
          <div class="casse-lookup" [class.invalide]="tente() && !produit()">
            <i class="bi bi-search"></i>
            <dc-item-lookup [produits]="articles()" [produit]="produit()" mode="achat" [invalide]="tente() && !produit()" (choix)="choisir($event)" />
          </div>
          @if (tente() && !produit()) {
            <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ 'Choisissez l’article cassé' | t }}</div>
          }
          @if (produit(); as p) {
            <div class="casse-fiche">
              <div class="fiche-ico"><i class="bi bi-box-seam"></i></div>
              <div class="fiche-nom">
                <strong>{{ p.designation }}</strong>
                <span class="mono">{{ p.sku }}</span>
              </div>
              <div class="fiche-stats">
                <div><span>{{ 'En stock' | t }}</span><strong [class.text-danger]="p.quantiteStock <= 0">{{ p.quantiteStock }}</strong></div>
                <div><span>{{ 'Coût unitaire' | t }}</span><strong>{{ p.prixAchatHT | tnd }}</strong></div>
              </div>
            </div>
          }
        </section>

        <!-- 2. Quantité -->
        <section class="etape">
          <label class="etape-tete" for="casse-qte"><span class="num" [class.ok]="!!produit() && !erreurQuantite()">2</span>{{ 'Quantité cassée' | t }} <span class="req">*</span></label>
          <div class="casse-qte">
            <div class="stepper" [class.invalide]="tente() && erreurQuantite()">
              <button type="button" (click)="ajuster(-1)" [disabled]="quantite() <= 1" [attr.aria-label]="'Diminuer' | t"><i class="bi bi-dash-lg"></i></button>
              <input id="casse-qte" type="number" min="1" step="1" [attr.max]="produit()?.quantiteStock ?? null" [value]="quantite()"
                (input)="quantite.set(+$any($event.target).value)" />
              <button type="button" (click)="ajuster(1)" [disabled]="!!produit() && quantite() >= produit()!.quantiteStock" [attr.aria-label]="'Augmenter' | t"><i class="bi bi-plus-lg"></i></button>
            </div>
            @if (produit(); as p) {
              <span class="stock-reste" [class.vide]="p.quantiteStock - quantite() <= 0">
                <i class="bi bi-box"></i> {{ 'Il restera {n} en stock' | t: { n: p.quantiteStock - quantite() } }}
              </span>
            }
          </div>
          @if (tente() && erreurQuantite(); as e) {
            <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ e }}</div>
          }
        </section>

        <!-- 3. Motif -->
        <section class="etape">
          <label class="etape-tete" for="casse-motif"><span class="num" [class.ok]="!!motif().trim()">3</span>{{ 'Motif' | t }} <span class="req">*</span></label>
          <div class="casse-chips">
            @for (m of motifsRapides; track m) {
              <button type="button" class="chip" [class.actif]="motif() === (m | t)" (click)="motif.set(traduire(m))">
                <i class="bi" [class]="'bi ' + icone(m)"></i> {{ m | t }}
              </button>
            }
          </div>
          <div class="motif-zone">
            <textarea id="casse-motif" class="input" rows="2" maxlength="200" [class.invalide]="tente() && !motif().trim()" [value]="motif()"
              [placeholder]="'Ou décrivez ce qui s’est passé…' | t" (input)="motif.set($any($event.target).value)"></textarea>
            <span class="compteur">{{ motif().length }}/200</span>
          </div>
          @if (tente() && !motif().trim()) {
            <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ 'Le motif de la casse est obligatoire' | t }}</div>
          }
        </section>
      </form>
      <div modal-footer class="casse-pied">
        @if (produit()) {
          <div class="pied-perte">
            <span>{{ 'Perte estimée' | t }}</span>
            <strong>− {{ perte() | tnd }}</strong>
          </div>
        }
        <button class="btn btn-danger declarer" type="submit" form="form-casse" [disabled]="enregistrement()">
          <i class="bi" [class.bi-heartbreak]="!enregistrement()" [class.bi-hourglass-split]="enregistrement()"></i>
          {{ 'Déclarer la casse' | t }}
        </button>
      </div>
    </dc-modal>
  `,
  styles: `
    .casse { display: flex; flex-direction: column; gap: 16px; }

    .casse-info {
      display: flex; gap: 10px; align-items: flex-start;
      padding: 10px 12px; border-radius: 8px;
      background: var(--bc-amber-bg); color: var(--bc-amber-texte);
      font-size: 13px; line-height: 1.45;
    }
    .casse-info i { font-size: 16px; color: var(--bc-amber); margin-top: 1px; }

    .casse-champ { display: flex; flex-direction: column; gap: 6px; }
    .casse-lbl { font-size: 13px; font-weight: 600; color: var(--bc-text); }
    .casse-lbl .req { color: var(--bc-red-bar); }

    .casse-lookup { position: relative; }
    .casse-lookup > i {
      position: absolute; inset-inline-start: 12px; top: 50%; transform: translateY(-50%);
      color: var(--bc-muted); pointer-events: none; z-index: 1;
    }
    .casse-lookup ::ng-deep .cell-input {
      width: 100%; height: 38px; padding-inline-start: 36px;
      border: 1px solid var(--bc-border-strong); border-radius: 8px;
      background: var(--bc-surface); font-size: 14px;
    }
    .casse-lookup ::ng-deep .cell-input:focus { border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); outline: none; }
    .casse-lookup.invalide ::ng-deep .cell-input { border-color: var(--bc-red-bar); }

    .casse-fiche {
      display: grid; grid-template-columns: auto 1fr; gap: 12px;
      padding: 12px; border: 1px solid var(--bc-border); border-radius: 10px;
      background: var(--bc-accent-soft);
    }
    .fiche-ico {
      width: 40px; height: 40px; border-radius: 8px; display: grid; place-items: center;
      background: var(--bc-accent-light); color: var(--bc-accent); font-size: 18px;
    }
    .fiche-nom { display: flex; flex-direction: column; justify-content: center; min-width: 0; }
    .fiche-nom strong { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .fiche-nom .mono { font-size: 12px; color: var(--bc-muted); }
    .fiche-stats {
      grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
      padding-top: 10px; border-top: 1px dashed var(--bc-border-strong);
    }
    .fiche-stats div { display: flex; flex-direction: column; gap: 2px; }
    .fiche-stats span { font-size: 12px; color: var(--bc-muted); }
    .fiche-stats strong { font-size: 15px; }

    .casse-qte { display: flex; align-items: center; gap: 12px; }
    .stepper {
      display: inline-flex; align-items: stretch; height: 38px;
      border: 1px solid var(--bc-border-strong); border-radius: 8px; overflow: hidden; background: var(--bc-surface);
    }
    .stepper:focus-within { border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); }
    .stepper.invalide { border-color: var(--bc-red-bar); }
    .stepper button {
      width: 38px; border: 0; background: var(--bc-hover); color: var(--bc-text); cursor: pointer;
    }
    .stepper button:hover:not(:disabled) { background: var(--bc-accent-light); color: var(--bc-accent); }
    .stepper button:disabled { color: var(--bc-disabled); cursor: not-allowed; }
    .stepper input {
      width: 64px; border: 0; text-align: center; font-size: 15px; font-weight: 600;
      background: transparent; color: var(--bc-text); outline: none; -moz-appearance: textfield;
    }
    .stepper input::-webkit-outer-spin-button, .stepper input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    .casse-aide { font-size: 13px; color: var(--bc-muted); }

    .casse-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      padding: 4px 10px; border-radius: 999px; font-size: 12px; cursor: pointer;
      border: 1px solid var(--bc-border-strong); background: var(--bc-surface); color: var(--bc-text);
    }
    .chip:hover { border-color: var(--bc-accent); color: var(--bc-accent); }
    .chip.actif { background: var(--bc-accent-light); border-color: var(--bc-accent); color: var(--bc-accent); font-weight: 600; }

    textarea.input { width: 100%; border-radius: 8px; padding: 8px 10px; resize: vertical; min-height: 72px; font-size: 14px; }
    textarea.input:focus { border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); outline: none; }
    textarea.input.invalide { border-color: var(--bc-red-bar); }
    .casse-sous { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .compteur { font-size: 12px; color: var(--bc-muted); }

    .field-error { display: flex; align-items: center; gap: 4px; }

    .casse-perte {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 14px; border-radius: 10px;
      background: var(--bc-red-bg); color: var(--bc-red-texte);
      border-inline-start: 4px solid var(--bc-red-bar);
    }
    .casse-perte div { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
    .casse-perte strong { font-size: 18px; color: var(--bc-red); }

    .btn-danger i { margin-inline-end: 6px; }
    /* ---------- Nouveau design ---------- */
    .casse { gap: 14px; }
    .casse-info {
      align-items: center;
      gap: 10px;
      border: 1px solid color-mix(in srgb, var(--bc-red-bar) 25%, transparent);
      background: color-mix(in srgb, var(--bc-red-bar) 7%, var(--bc-surface));
      color: var(--bc-text-2);
      font-size: 12.5px;
    }
    .info-ico {
      display: grid; flex-shrink: 0; place-items: center; width: 32px; height: 32px; border-radius: 9px;
      background: var(--bc-red-bar); color: #fff; font-size: 15px;
    }
    .etape { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border: 1px solid var(--bc-border-2); border-radius: 12px; background: var(--bc-bg-2); }
    .etape-tete { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--bc-text); }
    .etape-tete .req { color: var(--bc-red-bar); }
    .num {
      display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%;
      background: var(--bc-border); color: var(--bc-text-2); font-size: 12px; font-weight: 700; transition: background 0.2s ease, color 0.2s ease;
    }
    .num.ok { background: var(--bc-green); color: #fff; }
    .casse-fiche { background: var(--bc-surface); }
    .stock-reste { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--bc-surface); border: 1px solid var(--bc-border-2); font-size: 12.5px; color: var(--bc-text-2); }
    .stock-reste.vide { border-color: color-mix(in srgb, var(--bc-red-bar) 40%, transparent); color: var(--bc-red); }
    .chip { display: inline-flex; align-items: center; gap: 6px; background: var(--bc-surface); }
    .chip.actif { background: var(--bc-red-bar); border-color: var(--bc-red-bar); color: #fff; }
    .chip:hover:not(.actif) { border-color: var(--bc-red-bar); color: var(--bc-red); }
    .motif-zone { position: relative; }
    .motif-zone textarea { width: 100%; resize: vertical; padding-bottom: 20px; background: var(--bc-surface); }
    .motif-zone .compteur { position: absolute; right: 10px; bottom: 6px; }
    .casse-pied { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
    .pied-perte { display: flex; flex-direction: column; line-height: 1.2; }
    .pied-perte span { font-size: 12px; color: var(--bc-muted); }
    .pied-perte strong { font-size: 18px; color: var(--bc-red); font-variant-numeric: tabular-nums; }
    .declarer { margin-inline-start: auto; height: 40px; padding: 0 22px; font-size: 14.5px; }
  `,
})
export class CasseDialogComponent {
  private readonly produitService = inject(ProduitService);
  private readonly stockService = inject(StockService);
  private readonly toast = inject(ToastService);

  readonly ouvert = input(false);
  /** Article proposé à l'ouverture (ligne sélectionnée), sinon à choisir. */
  readonly produitInitial = input<Produit | null>(null);
  readonly fermer = output<void>();
  readonly enregistre = output<MouvementStock>();

  readonly motifsRapides = MOTIFS_RAPIDES;
  readonly traduire = (texte: string): string => t(texte);
  icone(motif: string): string {
    return ICONES_MOTIFS[motif] ?? 'bi-dot';
  }

  /** Articles actifs en stock (seuls ceux-là peuvent être déclarés cassés). */
  readonly articles = signal<Produit[]>([]);
  readonly produit = signal<Produit | null>(null);
  readonly quantite = signal(1);
  readonly motif = signal('');
  readonly tente = signal(false);
  readonly enregistrement = signal(false);

  readonly perte = computed(() => arrondi3((this.produit()?.prixAchatHT ?? 0) * Math.max(0, this.quantite() || 0)));

  readonly erreurQuantite = computed(() => {
    const q = this.quantite();
    const p = this.produit();
    if (!Number.isInteger(q) || q < 1) return t('La quantité doit être au moins 1');
    if (p && q > p.quantiteStock) return t('Stock insuffisant : {n} disponible(s)', { n: p.quantiteStock });
    return null;
  });

  constructor() {
    // À chaque ouverture : formulaire vide, article proposé et liste des articles à jour
    effect(() => {
      if (!this.ouvert()) return;
      const initial = this.produitInitial();
      untracked(() => {
        this.produit.set(initial);
        this.quantite.set(1);
        this.motif.set('');
        this.tente.set(false);
        this.produitService.selection().subscribe((l) => this.articles.set(l.filter((p) => p.quantiteStock > 0)));
      });
    });
  }

  choisir(p: Produit): void {
    this.produit.set(p);
  }

  /** Boutons − / + : la quantité reste entre 1 et le stock disponible. */
  ajuster(pas: number): void {
    const max = this.produit()?.quantiteStock ?? Infinity;
    const q = Math.floor(this.quantite() || 0) + pas;
    this.quantite.set(Math.min(Math.max(1, q), Math.max(1, max)));
  }

  valider(): void {
    this.tente.set(true);
    const p = this.produit();
    if (!p || this.erreurQuantite() || !this.motif().trim()) return;
    this.enregistrement.set(true);
    this.stockService.declarerCasse({ produitId: p.id, quantite: this.quantite(), motif: this.motif().trim() }).subscribe({
      next: (m) => {
        this.enregistrement.set(false);
        this.toast.success(
          t('Casse {ref} enregistrée : {n} × {article} sorti(s) du stock', { ref: m.referenceDocument ?? '', n: m.quantite, article: p.designation }),
        );
        this.enregistre.emit(m);
        this.fermer.emit();
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
