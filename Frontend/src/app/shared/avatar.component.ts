import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { PhotoService } from '../core/services/photo.service';
import { VisageService } from '../core/services/visage.service';
import { TPipe } from '../core/i18n/t.pipe';

/**
 * Avatar d'un utilisateur : sa photo de profil si elle existe (squelette animé pendant le chargement,
 * puis fondu), sinon l'avatar par défaut (silhouette, comme Facebook), net à toutes les tailles (SVG).
 */
@Component({
  selector: 'dc-avatar',
  imports: [TPipe],
  host: {
    class: 'dc-avatar',
    '[style.width.px]': 'taille()',
    '[style.height.px]': 'taille()',
    '[class.charge]': 'chargee()',
  },
  template: `
    <!-- Contenu rond (rogné) ; le sceau « vérifié » déborde du cercle -->
    <span class="rond">
      @if (src(); as s) {
        @if (!chargee()) { <span class="squelette" aria-hidden="true"></span> }
        <img [src]="s" [alt]="nom()" (load)="chargee.set(true)" draggable="false" />
      } @else if (attente()) {
        <span class="squelette" aria-hidden="true"></span>
      } @else {
        <!-- Avatar par défaut (comme Facebook) : silhouette claire sur fond gris, nette à toutes les tailles -->
        <svg class="defaut" viewBox="0 0 100 100" role="img" [attr.aria-label]="nom()">
          <defs><clipPath [attr.id]="'c' + uid"><circle cx="50" cy="50" r="50" /></clipPath></defs>
          <g [attr.clip-path]="'url(#c' + uid + ')'">
            <rect class="fond" width="100" height="100" />
            <circle class="corps" cx="50" cy="38" r="17.5" />
            <path class="corps" d="M50 61c-19.5 0-33.5 10.5-36.5 27.5L12 100h76l-1.5-11.5C83.5 71.5 69.5 61 50 61z" />
          </g>
        </svg>
      }
    </span>
    @if (verifie()) {
      <span class="sceau" [style.width.px]="tailleSceau()" [style.height.px]="tailleSceau()" [title]="'Face ID vérifié' | t">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="sceau-fond" d="M12 1.6l2.55 1.86 3.15-.05.97 3 2.55 1.86-.97 3 .97 3-2.55 1.86-.97 3-3.15-.05L12 22.4l-2.55-1.86-3.15.05-.97-3L2.78 15.7l.97-3-.97-3 2.55-1.86.97-3 3.15.05z"/><path class="sceau-coche" d="M7.6 12.3l3 3 5.8-6.1" /></svg>
      </span>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: inline-block;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--bc-bg-2, #eceff1);
      vertical-align: middle;
      user-select: none;
    }
    .rond { position: absolute; inset: 0; display: block; overflow: hidden; border-radius: 50%; }
    .rond > svg, .rond > img { display: block; width: 100%; height: 100%; }
    /* Sceau bleu « Face ID vérifié », en bas à droite */
    .sceau {
      position: absolute;
      right: -3%;
      bottom: -3%;
      z-index: 1;
      display: block;
      filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.25));
    }
    .sceau svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .sceau-fond { fill: #1d9bf0; stroke: var(--bc-surface, #fff); stroke-width: 1.8; stroke-linejoin: round; paint-order: stroke; }
    .sceau-coche { fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    .fond { fill: #c9ccd1; }
    .corps { fill: #fff; }
    :host-context([data-theme='sombre']) .fond { fill: #4e4f50; }
    :host-context([data-theme='sombre']) .corps { fill: #b0b3b8; }
    img { object-fit: cover; opacity: 0; transition: opacity 0.35s ease; }
    :host(.charge) img { opacity: 1; }
    .squelette {
      position: absolute;
      inset: 0;
      background: linear-gradient(100deg, #e4e6eb 30%, #f5f6f7 50%, #e4e6eb 70%);
      background-size: 300% 100%;
      animation: miroir 1.2s ease-in-out infinite;
    }
    :host-context([data-theme='sombre']) .squelette {
      background: linear-gradient(100deg, #3a3b3c 30%, #4e4f50 50%, #3a3b3c 70%);
      background-size: 300% 100%;
    }
    @keyframes miroir { from { background-position: 100% 0; } to { background-position: 0 0; } }
  `,
})
export class AvatarComponent {
  private static compteur = 0;
  private readonly photos = inject(PhotoService);

  readonly utilisateurId = input<number | null | undefined>(null);
  readonly photoVersion = input<number | null | undefined>(null);
  readonly nom = input<string>('');
  readonly taille = input<number>(36);
  /** Affiche le sceau « Face ID vérifié » si cet utilisateur a configuré Face ID (listes de l'administrateur). */
  readonly badgeFaceId = input(false);

  private readonly visages = inject(VisageService);
  readonly verifie = computed(() => {
    const id = this.utilisateurId();
    return this.badgeFaceId() && !!id && this.visages.idsVerifies().has(id);
  });
  /** Sceau proportionnel à la photo (lisible même sur les petites photos des tableaux). */
  readonly tailleSceau = computed(() => Math.max(12, Math.round(this.taille() * 0.42)));

  readonly uid = ++AvatarComponent.compteur;
  readonly src = signal<string | null>(null);
  readonly attente = signal(false);
  readonly chargee = signal(false);

  constructor() {
    effect((onCleanup) => {
      const id = this.utilisateurId();
      const v = this.photoVersion();
      this.src.set(null);
      this.chargee.set(false);
      if (!id || !v) {
        this.attente.set(false);
        return;
      }
      this.attente.set(true);
      const sub = this.photos.photo(id, v).subscribe({
        next: (url) => {
          this.attente.set(false);
          this.src.set(url);
        },
        // Photo introuvable : avatar par défaut
        error: () => this.attente.set(false),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }
}
