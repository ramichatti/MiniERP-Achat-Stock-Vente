import { Component, input } from '@angular/core';
import { changerLangue, Langue, LANGUE, LANGUES } from '../core/i18n/i18n';

/** Sélecteur de langue FR / EN / AR (barre d'application et page de connexion). */
@Component({
  selector: 'dc-langue',
  template: `
    <div class="langues" [class.sombre]="sombre()" role="group" [attr.aria-label]="LANGUE === 'en' ? 'Language' : LANGUE === 'ar' ? 'اللغة' : 'Langue'">
      @for (l of langues; track l.code) {
        <button type="button" [class.active]="l.code === LANGUE" [attr.aria-pressed]="l.code === LANGUE" [title]="l.libelle" (click)="changer(l.code)">
          {{ l.court }}
        </button>
      }
    </div>
  `,
  styles: `
    .langues {
      display: inline-flex;
      padding: 2px;
      border: 1px solid var(--bc-border);
      border-radius: 999px;
      background: var(--bc-surface);
    }
    .langues button {
      min-width: 34px;
      height: 26px;
      padding: 0 8px;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: var(--bc-muted);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.03em;
      cursor: pointer;
    }
    .langues button:hover { color: var(--bc-text); }
    .langues button.active { background: var(--bc-accent); color: #fff; }
    .langues.sombre { border-color: rgba(255, 255, 255, 0.25); background: rgba(255, 255, 255, 0.08); }
    .langues.sombre button { color: rgba(255, 255, 255, 0.75); }
    .langues.sombre button:hover { color: #fff; }
    .langues.sombre button.active { background: #fff; color: #1f1f1f; }
  `,
})
export class LangueComponent {
  /** Version pour fond sombre (barre d'application). */
  readonly sombre = input(false);
  readonly langues = LANGUES;
  readonly LANGUE = LANGUE;

  changer(code: Langue): void {
    changerLangue(code);
  }
}
