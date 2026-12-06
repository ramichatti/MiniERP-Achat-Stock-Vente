import { Component } from '@angular/core';
import { changerTheme, Theme, THEME } from '../core/theme';
import { TPipe } from '../core/i18n/t.pipe';

/** Sélecteur du mode d'affichage clair / sombre (menu du profil, sous la langue). */
@Component({
  selector: 'dc-theme',
  imports: [TPipe],
  template: `
    <div class="modes" role="group" [attr.aria-label]="'Mode d’affichage' | t">
      @for (m of modes; track m.code) {
        <button type="button" [class.active]="m.code === theme()" [attr.aria-pressed]="m.code === theme()"
          [title]="m.libelle | t" [attr.aria-label]="m.libelle | t" (click)="changer(m.code)">
          <i class="bi" [class]="'bi ' + m.icone"></i>
        </button>
      }
    </div>
  `,
  styles: `
    .modes {
      display: inline-flex;
      padding: 2px;
      border: 1px solid var(--bc-border);
      border-radius: 999px;
      background: var(--bc-surface);
    }
    .modes button {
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
    .modes button:hover { color: var(--bc-text); }
    .modes button.active { background: var(--bc-accent); color: #fff; }
  `,
})
export class ThemeComponent {
  readonly theme = THEME;
  readonly modes: { code: Theme; libelle: string; icone: string }[] = [
    { code: 'clair', libelle: 'Mode clair', icone: 'bi-sun' },
    { code: 'sombre', libelle: 'Mode sombre', icone: 'bi-moon-stars' },
  ];

  changer(code: Theme): void {
    changerTheme(code);
  }
}
