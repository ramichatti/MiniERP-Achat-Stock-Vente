import { Component, computed, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/t.pipe';

/**
 * FastTab Business Central : section repliable d'une fiche ou d'un document.
 * Le résumé s'affiche à droite de l'en-tête quand l'onglet est replié. Le titre (texte français) est traduit.
 */
@Component({
  selector: 'dc-fasttab',
  imports: [TPipe],
  template: `
    <section class="fasttab">
      <button type="button" class="fasttab-head" [class.ferme]="!ouvert()" (click)="ouvert.set(!ouvert())" [attr.aria-expanded]="ouvert()">
        <i class="bi bi-chevron-down chev"></i>
        <span class="titre">{{ titre() | t }}</span>
        @if (!ouvert() && resume()) { <span class="resume">{{ resume() }}</span> }
      </button>
      @if (ouvert()) {
        <div class="fasttab-body"><ng-content /></div>
      }
    </section>
  `,
})
export class FasttabComponent {
  readonly titre = input.required<string>();
  readonly resume = input<string | null>(null);
  readonly ouvert = model(true);
}

/** FactBox : bloc d'informations contextuelles dans le volet de droite (titre traduit). */
@Component({
  selector: 'dc-factbox',
  imports: [TPipe],
  template: `
    <div class="factbox">
      <button type="button" class="factbox-head" (click)="ouvert.set(!ouvert())">
        {{ titre() | t }}
        <i class="bi chev" [class.bi-chevron-up]="ouvert()" [class.bi-chevron-down]="!ouvert()"></i>
      </button>
      @if (ouvert()) {
        <div class="factbox-body"><ng-content /></div>
      }
    </div>
  `,
})
export class FactboxComponent {
  readonly titre = input.required<string>();
  readonly ouvert = model(true);
}

export type StyleCue = 'favorable' | 'ambigu' | 'defavorable' | 'neutre' | 'standard';

/** Cue (tuile d'indicateur) du Role Center, cliquable vers la liste filtrée. */
@Component({
  selector: 'dc-cue',
  imports: [RouterLink, TPipe],
  template: `
    <a class="cue" [class]="'cue ' + style()" [routerLink]="lien()" [queryParams]="params()" [title]="libelle() | t">
      <span class="cue-label">{{ libelle() | t }}</span>
      <span class="cue-valeur" [class.long]="longue()">{{ valeur() }}</span>
    </a>
  `,
})
export class CueComponent {
  readonly libelle = input.required<string>();
  readonly valeur = input.required<string | number>();
  readonly lien = input.required<string>();
  readonly params = input<Record<string, string | number> | null>(null);
  readonly style = input<StyleCue>('standard');
  readonly longue = computed(() => String(this.valeur()).length > 7);
}
