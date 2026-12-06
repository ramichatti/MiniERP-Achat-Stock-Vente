import { Component, computed, effect, input, output, signal } from '@angular/core';
import { Categorie, Produit } from '../core/models';
import { ModalComponent } from './modal.component';
import { TndPipe } from './tnd.pipe';
import { TPipe } from '../core/i18n/t.pipe';

export interface ArticleChoisi {
  produit: Produit;
  quantite: number;
}

/** Action « Sélectionner des articles » : choix multiple dans le catalogue avec quantités. */
@Component({
  selector: 'dc-select-articles',
  imports: [TPipe, ModalComponent, TndPipe],
  styles: `.oeil { margin-inline-start: 4px; padding: 0 2px; border: none; background: transparent; color: var(--bc-muted); cursor: pointer; } .oeil:hover { color: var(--bc-accent); }`,
  template: `
    <dc-modal [ouvert]="ouvert()" titre="Sélectionner des articles" taille="xl" (fermer)="fermer.emit()">
      <div class="flex gap-2 flex-wrap mb-3">
        <div class="cmd-search" style="margin-inline-start: 0">
          <i class="bi bi-search"></i>
          <input [placeholder]="'Rechercher (SKU, nom, catégorie)' | t" [value]="q()" (input)="q.set($any($event.target).value)" />
        </div>
        <select class="input" style="width: 220px" (change)="categorieId.set(+$any($event.target).value || null)">
          <option value="">{{ 'Toutes les catégories' | t }}</option>
          @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.nom }}</option> }
        </select>
        <span class="ms-auto text-muted small">{{ '{n} article(s) sélectionné(s)' | t: { n: nbChoisis() } }}</span>
      </div>
      <div class="table-wrap" style="max-height: 52vh; overflow-y: auto">
        <table class="table">
          <thead>
            <tr>
              <th style="width: 36px"></th>
              <th>{{ 'SKU' | t }}</th>
              <th>{{ 'Nom' | t }}</th>
              <th>{{ 'Catégorie' | t }}</th>
              @if (mode() === 'vente') { <th>{{ 'Fournisseur' | t }}</th> }
              <th class="num">{{ 'Stock' | t }}</th>
              <th class="num">
                {{ (mode() === 'vente' ? 'Prix vendeur' : 'Coût unitaire') | t }}
                @if (mode() === 'vente') {
                  <button type="button" class="oeil" (mousedown)="$event.preventDefault()" (click)="$event.stopPropagation(); prixVisibles.set(!prixVisibles())"
                    [title]="(prixVisibles() ? 'Masquer le prix vendeur' : 'Afficher le prix vendeur') | t">
                    <i class="bi" [class.bi-eye]="!prixVisibles()" [class.bi-eye-slash]="prixVisibles()"></i>
                  </button>
                }
              </th>
              <th class="num" style="width: 110px">{{ 'Quantité' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (p of filtres(); track p.id) {
              <tr [class.selected]="quantites()[p.id]" class="clickable" (click)="basculer(p)">
                <td><input type="checkbox" [checked]="!!quantites()[p.id]" (click)="$event.stopPropagation(); basculer(p)" /></td>
                <td class="mono small nowrap">{{ p.sku }}</td>
                <td>{{ p.designation }}@if (p.couleur || p.design) { <span class="text-muted small"> · {{ p.couleur }}{{ p.couleur && p.design ? ' · ' : '' }}{{ p.design }}</span> }</td>
                <td class="text-muted">{{ p.categorieNom }}</td>
                @if (mode() === 'vente') { <td class="text-muted">{{ p.fournisseurNom ?? '—' }}</td> }
                <td class="num"><span class="stock-pill" [class]="'stock-pill stock-' + p.statutStock">{{ p.quantiteStock }}</span></td>
                <td class="num">{{ mode() === 'vente' ? (prixVisibles() ? (p.prixVenteTTC | tnd) : '•••••') : (p.prixAchatHT | tnd) }}</td>
                <td (click)="$event.stopPropagation()">
                  <input class="cell-input num" type="number" min="0" [value]="quantites()[p.id] || ''" placeholder="0"
                    (input)="definir(p, +$any($event.target).value || 0)" />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div modal-footer>
        <button class="btn btn-primary" [disabled]="!nbChoisis()" (click)="valider()">{{ 'OK' | t }}</button>
        <button class="btn" (click)="fermer.emit()">{{ 'Annuler' | t }}</button>
      </div>
    </dc-modal>
  `,
})
export class SelectArticlesComponent {
  readonly ouvert = input(false);
  readonly produits = input.required<Produit[]>();
  readonly categories = input<Categorie[]>([]);
  readonly mode = input<'vente' | 'achat'>('vente');
  /** Prix vendeur affiché (vente) : masqué par défaut pour que le client ne le voie pas. */
  readonly prixVisibles = signal(false);
  readonly fermer = output<void>();
  readonly ajouter = output<ArticleChoisi[]>();

  readonly q = signal('');
  readonly categorieId = signal<number | null>(null);
  readonly quantites = signal<Record<number, number>>({});

  readonly filtres = computed(() => {
    const q = this.q().trim().toLowerCase();
    const cat = this.categorieId();
    return this.produits().filter(
      (p) =>
        (!cat || p.categorieId === cat) &&
        (!q || [p.sku, p.designation, p.categorieNom, p.sousCategorieNom].some((v) => v?.toLowerCase().includes(q))),
    );
  });

  readonly nbChoisis = computed(() => Object.values(this.quantites()).filter((q) => q > 0).length);

  constructor() {
    effect(() => {
      if (this.ouvert()) {
        this.quantites.set({});
        this.q.set('');
      }
    });
  }

  basculer(p: Produit): void {
    this.definir(p, this.quantites()[p.id] ? 0 : 1);
  }

  definir(p: Produit, quantite: number): void {
    this.quantites.update((m) => {
      const copie = { ...m };
      if (quantite > 0) copie[p.id] = quantite;
      else delete copie[p.id];
      return copie;
    });
  }

  valider(): void {
    const q = this.quantites();
    this.ajouter.emit(
      this.produits()
        .filter((p) => q[p.id] > 0)
        .map((p) => ({ produit: p, quantite: q[p.id]! })),
    );
  }
}
