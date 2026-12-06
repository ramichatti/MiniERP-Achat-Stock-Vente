import { Component, computed, inject, input } from '@angular/core';
import { ApplicationService } from '../core/services/application.service';

/** Logo de l'application : logo personnalisé (Administration) ou logo DarCraft par défaut. */
@Component({
  selector: 'dc-logo',
  template: `<img [src]="source()" [width]="taille()" [height]="taille()" [alt]="application.nom()" draggable="false" />`,
  styles: `
    :host { display: inline-flex; flex-shrink: 0; }
    img { display: block; object-fit: contain; }
  `,
})
export class LogoComponent {
  readonly application = inject(ApplicationService);
  readonly taille = input(36);
  /** Version légère pour les petits affichages (barre d'application). */
  readonly source = computed(() => (this.taille() <= 48 ? this.application.logoPetit() : this.application.logo()));
}
