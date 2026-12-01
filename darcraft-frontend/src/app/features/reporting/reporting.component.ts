import { Component, computed, input } from '@angular/core';
import { TPipe } from '../../core/i18n/t.pipe';

/**
 * Reporting > Dashboard Achat / Dashboard Vente.
 * Pages vides pour l'instant : le cadre « powerbi » accueillera le rapport Power BI
 * (iframe « Publier sur le web » ou Power BI Embedded).
 */
@Component({
  selector: 'dc-reporting',
  imports: [TPipe],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Reporting' | t }}</div>
        <div class="bc-title">
          <h1>{{ titre() | t }}</h1>
        </div>
      </div>
      <div class="powerbi" [attr.data-rapport]="type()"></div>
    </div>
  `,
  styles: `
    .powerbi {
      min-height: calc(100vh - 230px);
      margin-top: 12px;
      background: #fff;
      border: 1px dashed var(--bc-border);
    }
  `,
})
export class ReportingComponent {
  /** Rapport affiché, fourni par la route (data: { type }). */
  readonly type = input<'achats' | 'ventes'>('ventes');
  readonly titre = computed(() => (this.type() === 'achats' ? 'Dashboard Achat' : 'Dashboard Vente'));
}
