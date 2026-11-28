import { Component, computed, input } from '@angular/core';
import { Etiquette, STATUTS_STOCK, TYPES_MOUVEMENT } from '../core/referentiels';

type Domaine = 'stock' | 'mouvement';

const TABLES: Record<Domaine, Record<string, Etiquette>> = {
  stock: STATUTS_STOCK,
  mouvement: TYPES_MOUVEMENT,
};

/** Badge de statut coloré (stock, mouvements). */
@Component({
  selector: 'dc-badge',
  template: `<span class="badge" [class]="'badge ' + etiquette().cls">{{ etiquette().label }}</span>`,
})
export class BadgeComponent {
  readonly domaine = input.required<Domaine>();
  readonly valeur = input.required<string>();

  readonly etiquette = computed<Etiquette>(
    () => TABLES[this.domaine()][this.valeur()] ?? { label: this.valeur(), cls: 'badge-neutral' },
  );
}
