import { Component, computed, input, output } from '@angular/core';

/** Pagination serveur (page indexée à partir de 0). */
@Component({
  selector: 'dc-paginator',
  template: `
    @if (total() > 0) {
      <div class="paginator">
        <span class="text-muted small">{{ debut() }}–{{ fin() }} sur {{ total() }} {{ libelle() }}</span>
        <div class="flex">
          <button class="btn-icon" [disabled]="page() === 0" (click)="aller(0)" aria-label="Première page"><i class="bi bi-chevron-bar-left"></i></button>
          <button class="btn-icon" [disabled]="page() === 0" (click)="aller(page() - 1)" aria-label="Page précédente"><i class="bi bi-chevron-left"></i></button>
          <span class="small px">Page {{ page() + 1 }} sur {{ pages() || 1 }}</span>
          <button class="btn-icon" [disabled]="page() >= pages() - 1" (click)="aller(page() + 1)" aria-label="Page suivante"><i class="bi bi-chevron-right"></i></button>
          <button class="btn-icon" [disabled]="page() >= pages() - 1" (click)="aller(pages() - 1)" aria-label="Dernière page"><i class="bi bi-chevron-bar-right"></i></button>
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
