import { Component, ElementRef, computed, effect, input, output, signal, viewChild } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';
import { ModalComponent } from './modal.component';

/** Côté de la zone de recadrage (px) et de l'image envoyée. */
const ZONE = 280;
const SORTIE = 512;

/**
 * Recadrage de la photo de profil : on glisse l'image pour la placer dans le cercle et on zoome
 * (curseur, molette). L'image recadrée (JPEG 512 × 512) est renvoyée par « valider ».
 */
@Component({
  selector: 'dc-photo-editeur',
  imports: [ModalComponent, TPipe],
  template: `
    <dc-modal [ouvert]="!!fichier()" titre="Photo de profil" taille="sm" (fermer)="annuler.emit()">
      <div class="editeur">
        <div class="zone" [style.width.px]="zone" [style.height.px]="zone"
          (pointerdown)="debut($event)" (pointermove)="deplacer($event)" (pointerup)="fin($event)" (pointercancel)="fin($event)"
          (wheel)="molette($event)">
          @if (image(); as img) {
            <img [src]="img.src" alt="" draggable="false" [style.width.px]="largeur()" [style.height.px]="hauteur()"
              [style.transform]="'translate(-50%, -50%) translate(' + x() + 'px, ' + y() + 'px)'" />
          }
          <span class="masque" aria-hidden="true"></span>
          @if (!glisse()) { <span class="astuce"><i class="bi bi-arrows-move"></i> {{ 'Glissez pour repositionner' | t }}</span> }
        </div>
        <div class="zoom">
          <button type="button" class="btn-icon" (click)="zoomer(zoom() - 0.2)" [attr.aria-label]="'Réduire' | t"><i class="bi bi-dash-lg"></i></button>
          <input type="range" min="1" max="3" step="0.01" [value]="zoom()" (input)="zoomer(+$any($event.target).value)" [attr.aria-label]="'Zoom' | t" />
          <button type="button" class="btn-icon" (click)="zoomer(zoom() + 0.2)" [attr.aria-label]="'Agrandir' | t"><i class="bi bi-plus-lg"></i></button>
        </div>
        <p class="note"><i class="bi bi-globe2"></i> {{ 'Votre photo est visible par les utilisateurs de l’application.' | t }}</p>
      </div>
      <div modal-footer>
        <button type="button" class="btn" (click)="annuler.emit()">{{ 'Annuler' | t }}</button>
        <button type="button" class="btn btn-primary" [disabled]="!image() || envoi()" (click)="exporter()">
          @if (envoi()) { <span class="spinner"></span> } @else { <i class="bi bi-check2"></i> }
          {{ 'Enregistrer' | t }}
        </button>
      </div>
    </dc-modal>
  `,
  styles: `
    .editeur { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .zone {
      position: relative;
      overflow: hidden;
      border-radius: 12px;
      background: #18191a;
      cursor: grab;
      touch-action: none;
      user-select: none;
    }
    .zone:active { cursor: grabbing; }
    img { position: absolute; top: 50%; left: 50%; max-width: none; pointer-events: none; }
    /* Cercle clair, extérieur assombri (comme les réseaux sociaux) */
    .masque {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.55);
      outline: 2px solid rgba(255, 255, 255, 0.9);
      outline-offset: -2px;
      pointer-events: none;
    }
    .astuce {
      position: absolute;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      font-size: 12px;
      white-space: nowrap;
      pointer-events: none;
    }
    .zoom { display: flex; align-items: center; gap: 8px; width: 100%; max-width: 300px; }
    .zoom input { flex: 1; accent-color: var(--bc-accent); }
    .note { margin: 0; font-size: 12px; color: var(--bc-muted); display: flex; gap: 6px; align-items: center; }
    .spinner {
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.5); border-top-color: #fff;
      border-radius: 50%; display: inline-block; animation: tour .7s linear infinite;
    }
    @keyframes tour { to { transform: rotate(360deg); } }
  `,
})
export class PhotoEditeurComponent {
  readonly fichier = input<File | null>(null);
  readonly envoi = input(false);
  readonly valider = output<Blob>();
  readonly annuler = output<void>();

  readonly zone = ZONE;
  readonly image = signal<HTMLImageElement | null>(null);
  readonly zoom = signal(1);
  readonly x = signal(0);
  readonly y = signal(0);
  readonly glisse = signal(false);
  private depart: { px: number; py: number; x: number; y: number } | null = null;

  /** Échelle pour que l'image couvre la zone (zoom 1), multipliée par le zoom. */
  private readonly echelle = computed(() => {
    const img = this.image();
    return img ? (ZONE / Math.min(img.naturalWidth, img.naturalHeight)) * this.zoom() : 1;
  });
  readonly largeur = computed(() => (this.image()?.naturalWidth ?? 0) * this.echelle());
  readonly hauteur = computed(() => (this.image()?.naturalHeight ?? 0) * this.echelle());

  constructor() {
    effect((onCleanup) => {
      const f = this.fichier();
      this.image.set(null);
      this.zoom.set(1);
      this.x.set(0);
      this.y.set(0);
      this.glisse.set(false);
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => this.image.set(img);
      img.src = url;
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  zoomer(z: number): void {
    this.zoom.set(Math.min(3, Math.max(1, z)));
    this.borner();
  }

  molette(e: WheelEvent): void {
    e.preventDefault();
    this.zoomer(this.zoom() - e.deltaY * 0.0015);
  }

  debut(e: PointerEvent): void {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.depart = { px: e.clientX, py: e.clientY, x: this.x(), y: this.y() };
    this.glisse.set(true);
  }

  deplacer(e: PointerEvent): void {
    if (!this.depart) return;
    this.x.set(this.depart.x + e.clientX - this.depart.px);
    this.y.set(this.depart.y + e.clientY - this.depart.py);
    this.borner();
  }

  fin(e: PointerEvent): void {
    this.depart = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  /** L'image couvre toujours tout le cercle (pas de bord vide). */
  private borner(): void {
    const mx = Math.max(0, (this.largeur() - ZONE) / 2);
    const my = Math.max(0, (this.hauteur() - ZONE) / 2);
    this.x.set(Math.min(mx, Math.max(-mx, this.x())));
    this.y.set(Math.min(my, Math.max(-my, this.y())));
  }

  exporter(): void {
    const img = this.image();
    if (!img) return;
    const s = this.echelle();
    const cote = ZONE / s;
    const sx = img.naturalWidth / 2 - this.x() / s - cote / 2;
    const sy = img.naturalHeight / 2 - this.y() / s - cote / 2;
    const canvas = document.createElement('canvas');
    canvas.width = SORTIE;
    canvas.height = SORTIE;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SORTIE, SORTIE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, cote, cote, 0, 0, SORTIE, SORTIE);
    canvas.toBlob((b) => b && this.valider.emit(b), 'image/jpeg', 0.92);
  }
}
