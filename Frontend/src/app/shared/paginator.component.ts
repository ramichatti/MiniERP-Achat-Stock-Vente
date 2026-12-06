import { Component, computed, input, output } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';

/** Pagination serveur (page indexée à partir de 0). */
@Component({
  selector: 'dc-paginator',
  imports: [TPipe],
  template: `
    @if (total() > 0) {
      <div class="paginator">
        <span class="text-muted small">{{ '{debut}–{fin} sur {total}' | t: { debut: debut(), fin: fin(), total: total() } }} {{ libelle() | t }}</span>
        <div class="flex">
          <button class="btn-icon" [disabled]="page() === 0" (click)="aller(0)" [attr.aria-label]="'Première page' | t"><i class="bi bi-chevron-bar-left"></i></button>
          <button class="btn-icon" [disabled]="page() === 0" (click)="aller(page() - 1)" [attr.aria-label]="'Page précédente' | t"><i class="bi bi-chevron-left"></i></button>
          <span class="small px">{{ 'Page {page} sur {pages}' | t: { page: page() + 1, pages: pages() || 1 } }}</span>
          <button class="btn-icon" [disabled]="page() >= pages() - 1" (click)="aller(page() + 1)" [attr.aria-label]="'Page suivante' | t"><i class="bi bi-chevron-right"></i></button>
          <button class="btn-icon" [disabled]="page() >= pages() - 1" (click)="aller(pages() - 1)" [attr.aria-label]="'Dernière page' | t"><i class="bi bi-chevron-bar-right"></i></button>
        </div>
      </div>
    }
  `,
  styles: `
    .paginator {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 8px 0;
    }
    .px { padding: 0 8px; }
    /* Téléphone : compteur au-dessus, boutons centrés et plus grands */
    @media (max-width: 640px) {
      .paginator { flex-direction: column; gap: 4px; padding: 12px 0 4px; }
      .btn-icon { width: 40px; height: 40px; font-size: 15px; }
    }
  `,
})
export class PaginatorComponent {
  readonly page = input(0);
  readonly pages = input(0);
  readonly total = input(0);
  readonly taille = input(10);
  readonly libelle = input('éléments');
  readonly pageChange = output<number>();

  readonly debut = computed(() => this.page() * this.taille() + 1);
  readonly fin = computed(() => Math.min((this.page() + 1) * this.taille(), this.total()));

  aller(p: number): void {
    if (p >= 0 && p < this.pages() && p !== this.page()) this.pageChange.emit(p);
  }
}
