import { Component, ElementRef, HostListener, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Produit } from '../core/models';
import { TndPipe } from './tnd.pipe';
import { TPipe } from '../core/i18n/t.pipe';

/** Largeur de la liste : plus large en vente (colonne Fournisseur en plus). */
const LARGEUR_PANNEAU = { achat: 520, vente: 680 };

/**
 * Champ de recherche d'article (lookup Business Central) :
 * on tape une référence ou un nom, une mini-grille propose les articles correspondants.
 * La liste est positionnée en « fixed » pour ne pas être coupée par une grille qui défile.
 */
@Component({
  selector: 'dc-item-lookup',
  imports: [TPipe, TndPipe],
  template: `
    <div class="lookup">
      <input
        #champ
        class="cell-input"
        [class.invalide]="invalide()"
        [value]="ouvert() ? texte() : libelle()"
        [placeholder]="'SKU, code-barres ou nom…' | t"
        [attr.aria-label]="'Article' | t"
        (focus)="ouvrir()"
        (input)="texte.set($any($event.target).value); ouvert.set(true); actif.set(0)"
        (keydown)="clavier($event)"
      />
      @if (ouvert() && position(); as pos) {
        <div class="lookup-panel" [style.top.px]="pos.top" [style.left.px]="pos.left" [style.width.px]="pos.largeur">
          <table>
            <thead>
              <tr>
                <th>{{ 'SKU' | t }}</th>
                <th>{{ 'Nom' | t }}</th>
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
              </tr>
            </thead>
            <tbody>
              @for (p of resultats(); track p.id; let i = $index) {
                <tr [class.actif]="i === actif()" (mousedown)="$event.preventDefault(); choisir(p)">
                  <td class="mono nowrap">{{ p.sku }}</td>
                  <td>{{ p.designation }}@if (p.couleur || p.design) { <span class="text-muted small"> · {{ p.couleur }}{{ p.couleur && p.design ? ' · ' : '' }}{{ p.design }}</span> }</td>
                  @if (mode() === 'vente') { <td class="text-muted">{{ p.fournisseurNom ?? '—' }}</td> }
                  <td class="num" [class.text-danger]="p.quantiteStock <= 0">{{ p.quantiteStock }}</td>
                  <td class="num">{{ mode() === 'vente' ? (prixVisibles() ? (p.prixVenteTTC | tnd: false) : '•••••') : (p.prixAchatHT | tnd: false) }}</td>
                </tr>
              } @empty {
                <tr><td [attr.colspan]="mode() === 'vente' ? 5 : 4" class="text-muted">{{ 'Aucun article trouvé' | t }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: `
    .oeil { margin-inline-start: 4px; padding: 0 2px; border: none; background: transparent; color: var(--bc-muted); cursor: pointer; }
    .oeil:hover { color: var(--bc-accent); }
    .lookup { position: relative; }
    .cell-input.invalide { border-color: var(--bc-red-bar); }
    .lookup-panel {
      position: fixed;
      max-height: 280px;
      overflow-y: auto;
      background: var(--bc-surface);
      box-shadow: var(--bc-shadow-16);
      border: 1px solid var(--bc-border);
      z-index: 900;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { position: sticky; top: 0; background: var(--bc-bg-2); text-align: left; padding: 6px 8px; font-weight: 600; }
    td { padding: 6px 8px; border-top: 1px solid var(--bc-border-2); cursor: pointer; }
    tr.actif td, tbody tr:hover td { background: var(--bc-select); }
    .num { text-align: right; }
  `,
})
export class ItemLookupComponent {
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  readonly produits = input.required<Produit[]>();
  readonly produit = input<Produit | null | undefined>(null);
  readonly mode = input<'vente' | 'achat'>('vente');
  /** Prix vendeur affiché (vente) : masqué par défaut pour que le client ne le voie pas. */
  readonly prixVisibles = signal(false);
  readonly invalide = input(false);
  readonly choix = output<Produit>();

  readonly ouvert = signal(false);
  readonly texte = signal('');
  readonly actif = signal(0);
  readonly position = signal<{ top: number; left: number; largeur: number } | null>(null);

  /** Texte du champ une fois l'article choisi : son SKU. */
  readonly libelle = computed(() => {
    const p = this.produit();
    return p ? p.sku : '';
  });

  readonly resultats = computed(() => {
    const q = this.texte().trim().toLowerCase();
    return this.produits()
      .filter((p) => !q || [p.sku, p.codeBarres, p.designation, p.categorieNom, p.sousCategorieNom, p.fournisseurNom].some((v) => v?.toLowerCase().includes(q)))
      .slice(0, 30);
  });

  /** Article dont le code-barres (EAN-13), le SKU ou le n° est exactement le texte saisi (scan). */
  private correspondanceExacte(): Produit | undefined {
    const q = this.texte().trim().toLowerCase();
    if (!q) return undefined;
    return this.produits().find((p) => [p.codeBarres, p.sku].some((v) => v?.toLowerCase() === q));
  }

  /** Place le curseur dans le champ (ligne suivante après un scan). */
  focus(): void {
    this.champ().nativeElement.focus();
  }

  ouvrir(): void {
    this.texte.set('');
    this.actif.set(0);
    this.placer();
    this.ouvert.set(true);
  }

  choisir(p: Produit): void {
    this.ouvert.set(false);
    this.choix.emit(p);
  }

  clavier(e: KeyboardEvent): void {
    const n = this.resultats().length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!this.ouvert()) this.ouvrir();
      this.actif.set(Math.min(this.actif() + 1, n - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.actif.set(Math.max(this.actif() - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Douchette (pistolet code-barres) : elle tape le code puis « Entrée ».
      // Un article dont le code-barres, le SKU ou le n° correspond exactement passe avant la ligne surlignée.
      const p = this.correspondanceExacte() ?? this.resultats()[this.actif()];
      if (p) this.choisir(p);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      this.ouvert.set(false);
    }
  }

  /** Calcule la position de la liste sous le champ, sans dépasser de l'écran. */
  private placer(): void {
    const r = this.champ().nativeElement.getBoundingClientRect();
    const largeur = Math.min(LARGEUR_PANNEAU[this.mode()], window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - largeur - 8));
    this.position.set({ top: r.bottom + 2, left, largeur });
  }

  @HostListener('document:mousedown', ['$event'])
  clicExterieur(e: MouseEvent): void {
    if (this.ouvert() && !this.hote.nativeElement.contains(e.target as Node)) this.ouvert.set(false);
  }

  /** La liste étant fixe, on la recale sous le champ si la page défile ou change de taille. */
  @HostListener('window:scroll')
  @HostListener('window:resize')
  recaler(): void {
    if (this.ouvert()) this.placer();
  }
}
