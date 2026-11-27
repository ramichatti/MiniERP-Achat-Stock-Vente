import { Component, computed, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * FastTab Business Central : section repliable d'une fiche ou d'un document.
 * Le résumé s'affiche à droite de l'en-tête quand l'onglet est replié.
 */
@Component({
  selector: 'dc-fasttab',
  template: `
    <section class="fasttab">
      <button type="button" class="fasttab-head" [class.ferme]="!ouvert()" (click)="ouvert.set(!ouvert())" [attr.aria-expanded]="ouvert()">
        <i class="bi bi-chevron-down chev"></i>
        <span class="titre">{{ titre() }}</span>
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

/** FactBox : bloc d'informations contextuelles dans le volet de droite. */
@Component({
  selector: 'dc-factbox',
  template: `
    <div class="factbox">
      <button type="button" class="factbox-head" (click)="ouvert.set(!ouvert())">
        {{ titre() }}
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
  imports: [RouterLink],
  template: `
    <a class="cue" [class]="'cue ' + style()" [routerLink]="lien()" [queryParams]="params()" [title]="libelle()">
      <span class="cue-label">{{ libelle() }}</span>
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
