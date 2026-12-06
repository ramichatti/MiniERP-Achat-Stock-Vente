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

/**
 * « Déclarer une casse » : un article cassé en magasin sort du stock (écriture « Sortie casse »).
 * L'article peut être choisi à l'ouverture (ligne sélectionnée) ou dans la liste de recherche.
 */
@Component({
  selector: 'dc-casse-dialog',
  imports: [TPipe, TndPipe, ModalComponent, ItemLookupComponent],
  template: `
    <dc-modal [ouvert]="ouvert()" titre="Déclarer une casse" (fermer)="fermer.emit()">
      <form id="form-casse" (submit)="$event.preventDefault(); valider()">
        <p class="small text-muted" style="margin: 0 0 10px">
          {{ 'Article cassé en magasin : la quantité sort du stock (écriture « Sortie casse »). Le coût unitaire ne change pas.' | t }}
        </p>
        <div class="bc-field">
          <span class="lbl">{{ 'Article' | t }} <span class="req">*</span></span>
          <div class="val casse-lookup">
            <dc-item-lookup [produits]="articles()" [produit]="produit()" mode="achat" [invalide]="tente() && !produit()" (choix)="choisir($event)" />
            @if (tente() && !produit()) { <div class="field-error">{{ 'Choisissez l’article cassé' | t }}</div> }
          </div>
        </div>
        @if (produit(); as p) {
          <div class="bc-field"><span class="lbl">{{ 'Nom' | t }}</span><div class="val ro">{{ p.designation }}</div></div>
          <div class="bc-field">
            <span class="lbl">{{ 'Stock disponible' | t }}</span>
            <div class="val ro" [class.text-danger]="p.quantiteStock <= 0">{{ p.quantiteStock }}</div>
          </div>
          <div class="bc-field"><span class="lbl">{{ 'Coût unitaire (CMUP)' | t }}</span><div class="val ro">{{ p.prixAchatHT | tnd }}</div></div>
        }
        <div class="bc-field">
          <span class="lbl">{{ 'Quantité cassée' | t }} <span class="req">*</span></span>
          <div class="val">
            <input class="input num" type="number" min="1" step="1" [attr.max]="produit()?.quantiteStock ?? null" [value]="quantite()"
              [attr.aria-label]="'Quantité cassée' | t" (input)="quantite.set(+$any($event.target).value)" />
            @if (tente() && erreurQuantite(); as e) { <div class="field-error">{{ e }}</div> }
          </div>
        </div>
        <div class="bc-field">
          <span class="lbl">{{ 'Motif' | t }} <span class="req">*</span></span>
          <div class="val">
            <textarea class="input" rows="2" maxlength="200" [value]="motif()" [placeholder]="'ex : Tombé de l’étagère, fissuré au déballage…' | t"
              [attr.aria-label]="'Motif' | t" (input)="motif.set($any($event.target).value)"></textarea>
            @if (tente() && !motif().trim()) { <div class="field-error">{{ 'Le motif de la casse est obligatoire' | t }}</div> }
          </div>
        </div>
        @if (produit()) {
          <div class="bc-field">
            <span class="lbl">{{ 'Perte estimée (au coût)' | t }}</span>
            <div class="val ro fw-600 text-danger">{{ perte() | tnd }}</div>
          </div>
        }
      </form>
      <div modal-footer>
        <button class="btn btn-primary" type="submit" form="form-casse" [disabled]="enregistrement()">{{ 'OK' | t }}</button>
        <button class="btn" type="button" (click)="fermer.emit()">{{ 'Annuler' | t }}</button>
      </div>
    </dc-modal>
  `,
  styles: `
    .casse-lookup ::ng-deep .cell-input { border-color: var(--bc-border-strong); background: var(--bc-surface); height: 32px; }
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
