import { Component, HostListener, input, output } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';

/**
 * Fenêtre modale générique.
 * Contenu projeté dans le corps ; boutons d'action via l'attribut [modal-footer].
 */
@Component({
  selector: 'dc-modal',
  imports: [TPipe],
  template: `
    @if (ouvert()) {
      <div class="modal-backdrop" (mousedown)="clicFond($event)">
        <div class="modal" [attr.data-size]="taille()" role="dialog" aria-modal="true" (mousedown)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ titre() | t }}</h3>
            <button type="button" class="btn-icon" (click)="fermer.emit()" [attr.aria-label]="'Fermer' | t">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <div class="modal-body">
            <ng-content />
          </div>
          <div class="modal-footer"><ng-content select="[modal-footer]" /></div>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly ouvert = input(false);
  readonly titre = input('');
  readonly taille = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  readonly fermer = output<void>();

  clicFond(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.fermer.emit();
  }

  @HostListener('document:keydown.escape')
  echap(): void {
    if (this.ouvert()) this.fermer.emit();
  }
}
