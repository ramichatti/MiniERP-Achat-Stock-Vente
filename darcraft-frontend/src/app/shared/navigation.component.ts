import { Component, inject } from '@angular/core';
import { changerNavigation } from '../core/navigation';
import { Navigation } from '../core/models';
import { ApplicationService } from '../core/services/application.service';
import { TPipe } from '../core/i18n/t.pipe';

/** Sélecteur de la position des menus : barre latérale ou barre en haut (menu du profil, sous le mode). */
@Component({
  selector: 'dc-navigation',
  imports: [TPipe],
  template: `
    <div class="choix" role="group" [attr.aria-label]="'Navigation' | t">
      @for (n of options; track n.code) {
        <button type="button" [class.active]="n.code === app.navigation()" [attr.aria-pressed]="n.code === app.navigation()"
          [title]="n.libelle | t" [attr.aria-label]="n.libelle | t" (click)="changer(n.code)">
          <i [class]="'bi ' + n.icone"></i>
        </button>
      }
    </div>
  `,
  styles: `
    .choix {
      display: inline-flex;
      padding: 2px;
      border: 1px solid var(--bc-border);
      border-radius: 999px;
      background: var(--bc-surface);
    }
    .choix button {
      display: inline-grid;
      place-items: center;
      min-width: 34px;
      height: 26px;
      padding: 0 8px;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: var(--bc-muted);
      font-size: 13px;
      cursor: pointer;
    }
    .choix button:hover { color: var(--bc-text); }
    .choix button.active { background: var(--bc-accent); color: #fff; }
  `,
})
export class NavigationComponent {
  readonly app = inject(ApplicationService);
  readonly options: { code: Navigation; libelle: string; icone: string }[] = [
    { code: 'GAUCHE', libelle: 'Barre latérale', icone: 'bi-layout-sidebar' },
    { code: 'HAUT', libelle: 'Barre en haut', icone: 'bi-window' },
  ];

  changer(code: Navigation): void {
    changerNavigation(code);
  }
}
