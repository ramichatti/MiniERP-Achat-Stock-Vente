import { Component, ElementRef, OnDestroy, afterNextRender, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';
import { AnalyseVisage, VisageService } from '../core/services/visage.service';

const SEGMENTS = 60;
/** Inclinaison de tête à partir de laquelle un segment de l'anneau se remplit. */
const INCLINAISON_MIN = 0.16;
/** Signatures gardées à l'enregistrement : 3 de face + une par huitième de cercle. */
const PRISES_FACE = 3;

type Etape = 'chargement' | 'cadrage' | 'scan' | 'clignement' | 'termine' | 'erreur';

/**
 * Caméra Face ID (façon iPhone) : visage dans un cercle entouré de 60 traits.
 * - inscription : bouger lentement la tête pour remplir l'anneau ; émet les signatures du visage ;
 * - connexion : regarder la caméra ; émet les signatures de 2 images de face (reconnaissance immédiate).
 */
@Component({
  selector: 'dc-faceid-camera',
  imports: [TPipe],
  template: `
    @if (ouvert()) {
      <div class="fond" role="dialog" aria-modal="true" [attr.aria-label]="'Face ID' | t">
        <div class="boite">
          <div class="titre">
            <i class="bi bi-person-bounding-box"></i>
            {{ (mode() === 'inscription' ? 'Configurer Face ID' : 'Connexion par Face ID') | t }}
          </div>

          <div class="scene" [class.ok]="etape() === 'termine'" [class.erreur]="etape() === 'erreur'">
            <svg class="anneau" viewBox="0 0 320 320" aria-hidden="true">
              @for (s of segments; track s.i) {
                <line [attr.x1]="s.x1" [attr.y1]="s.y1" [attr.x2]="s.x2" [attr.y2]="s.y2"
                  [class.plein]="remplis()[s.i]" [class.actif]="mode() === 'connexion' && etape() === 'clignement' && (s.i + tic()) % 12 < 3" />
              }
            </svg>
            <div class="cercle">
              <video #video autoplay playsinline muted [class.visible]="etape() !== 'chargement' && etape() !== 'erreur'"></video>
              @if (etape() === 'chargement') { <span class="attente"><span class="spinner"></span></span> }
              @if (etape() === 'termine') { <span class="coche"><i class="bi bi-check-lg"></i></span> }
              @if (etape() === 'erreur') { <span class="coche rouge"><i class="bi bi-camera-video-off"></i></span> }
            </div>
            <!-- Flèche sur le bord du cercle : direction où tourner la tête -->
            @if (cible(); as a) {
              <span class="fleche" [style.transform]="'rotate(' + a + 'deg)'" aria-hidden="true"><i class="bi bi-chevron-double-right"></i></span>
            } @else if (cible() === 0) {
              <span class="fleche" style="transform: rotate(0deg)" aria-hidden="true"><i class="bi bi-chevron-double-right"></i></span>
            }
          </div>

          <p class="consigne" aria-live="polite">{{ consigne() | t }}</p>
          @if (mode() === 'inscription' && (etape() === 'scan' || etape() === 'cadrage')) {
            <div class="progression"><span [style.width.%]="progression()"></span></div>
          }

          <div class="actions">
            @if (etape() === 'erreur') {
              <button type="button" class="btn btn-primary" (click)="demarrer()">{{ 'Réessayer' | t }}</button>
            }
            <button type="button" class="btn" (click)="fermer()">{{ (etape() === 'termine' ? 'Fermer' : 'Annuler') | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    /* Couleurs selon le thème : fenêtre blanche en mode clair, sombre en mode sombre */
    :host {
      --fi-fond: var(--bc-surface, #fff);
      --fi-texte: var(--bc-text, #1c1c1e);
      --fi-texte-2: var(--bc-text-2, #3a3a3c);
      --fi-trait: color-mix(in srgb, var(--bc-text, #000) 16%, transparent);
      --fi-trait-actif: color-mix(in srgb, var(--bc-text, #000) 55%, transparent);
      --fi-cercle: var(--bc-bg-2, #f2f2f7);
      --fi-voile: rgba(15, 23, 42, 0.45);
      --fi-bouton: color-mix(in srgb, var(--bc-text, #000) 8%, transparent);
      --fi-vert: #34c759;
    }
    :host-context([data-theme='sombre']) {
      --fi-voile: rgba(0, 0, 0, 0.72);
      --fi-cercle: #1c1c1e;
    }
    .fond {
      position: fixed;
      inset: 0;
      z-index: 2000;
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--fi-voile);
      backdrop-filter: blur(6px);
      animation: apparition 0.2s ease;
    }
    .boite {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      width: min(400px, 100%);
      padding: 22px 22px 18px;
      border-radius: 24px;
      border: 1px solid color-mix(in srgb, var(--fi-texte) 8%, transparent);
      background: var(--fi-fond);
      color: var(--fi-texte);
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
    }
    .titre { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 600; }
    .titre i { color: var(--fi-vert); font-size: 20px; }
    .scene { position: relative; width: 280px; height: 280px; }
    .anneau { position: absolute; inset: 0; width: 100%; height: 100%; }
    .anneau line { stroke: var(--fi-trait); stroke-width: 4; stroke-linecap: round; transition: stroke 0.25s ease; }
    .anneau line.plein { stroke: var(--fi-vert); }
    .anneau line.actif { stroke: var(--fi-trait-actif); }
    .scene.ok .anneau line { stroke: var(--fi-vert); }
    .scene.erreur .anneau line { stroke: rgba(255, 69, 58, 0.5); }
    .cercle {
      position: absolute;
      inset: 34px;
      overflow: hidden;
      border-radius: 50%;
      background: var(--fi-cercle);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fi-texte) 8%, transparent);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
      opacity: 0;
      transition: opacity 0.4s ease, filter 0.4s ease;
    }
    video.visible { opacity: 1; }
    .scene.ok video { filter: blur(6px) brightness(0.6); }
    .attente, .coche { position: absolute; inset: 0; display: grid; place-items: center; }
    /* Flèche : tourne autour du centre, posée sur le bord du visage, pointe vers l'extérieur */
    .fleche {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none;
    }
    .fleche i {
      position: absolute;
      top: -17px;
      left: 76px;
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #34c759;
      color: #fff;
      font-size: 18px;
      box-shadow: 0 0 0 4px rgba(52, 199, 89, 0.3), 0 4px 14px rgba(0, 0, 0, 0.45);
      animation: pousse 1s ease-in-out infinite;
    }
    @keyframes pousse {
      0%, 100% { transform: translateX(0); }
      50% { transform: translateX(10px); }
    }
    .coche i {
      display: grid;
      place-items: center;
      width: 84px;
      height: 84px;
      border-radius: 50%;
      background: #34c759;
      color: #fff;
      font-size: 46px;
      animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .coche.rouge i { background: #ff453a; font-size: 34px; }
    .spinner {
      width: 34px;
      height: 34px;
      border: 3px solid var(--fi-trait);
      border-top-color: var(--fi-vert);
      border-radius: 50%;
      animation: tour 0.8s linear infinite;
    }
    .consigne { min-height: 42px; margin: 0; font-size: 15px; text-align: center; color: var(--fi-texte-2); }
    .progression { width: 70%; height: 4px; overflow: hidden; border-radius: 99px; background: var(--fi-trait); }
    .progression span { display: block; height: 100%; background: var(--fi-vert); transition: width 0.25s ease; }
    .actions { display: flex; gap: 8px; }
    .actions .btn { border-radius: 99px; min-width: 110px; }
    .actions .btn:not(.btn-primary) { background: var(--fi-bouton); border-color: transparent; color: var(--fi-texte); }
    @keyframes tour { to { transform: rotate(360deg); } }
    @keyframes pop { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes apparition { from { opacity: 0; } to { opacity: 1; } }
  `,
})
export class FaceIdCameraComponent implements OnDestroy {
  private readonly visage = inject(VisageService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly ouvert = input(false);
  readonly mode = input<'inscription' | 'connexion'>('connexion');
  /** Inscription : signatures du visage (face + angles). */
  readonly inscrit = output<number[][]>();
  /** Connexion : signatures de 2 images de face. */
  readonly reconnu = output<number[][]>();
  readonly annule = output<void>();

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  readonly etape = signal<Etape>('chargement');
  readonly message = signal('');
  readonly remplis = signal<boolean[]>(new Array(SEGMENTS).fill(false));
  readonly tic = signal(0);
  readonly progression = computed(() => Math.round((this.remplis().filter(Boolean).length / SEGMENTS) * 100));

  /**
   * Direction à regarder pour finir le cercle : milieu de la plus grande partie encore grise
   * (degrés, 0 = droite, 90 = bas, sens des aiguilles d'une montre) ; null hors du scan.
   */
  readonly cible = computed<number | null>(() => {
    if (this.mode() !== 'inscription' || this.etape() !== 'scan') return null;
    const r = this.remplis();
    if (r.every(Boolean)) return null;
    // Plus longue suite de traits gris (le cercle boucle : on part d'un trait rempli)
    const depart = r.findIndex(Boolean);
    // Rien de rempli au début du scan : on commence par le haut
    if (depart < 0) return 270;
    let meilleur = { debut: 0, longueur: 0 };
    let debut = -1;
    for (let k = 1; k <= SEGMENTS; k++) {
      const i = (depart + k) % SEGMENTS;
      if (!r[i]) {
        if (debut < 0) debut = i;
      } else if (debut >= 0) {
        const longueur = (i - debut + SEGMENTS) % SEGMENTS;
        if (longueur > meilleur.longueur) meilleur = { debut, longueur };
        debut = -1;
      }
    }
    if (!meilleur.longueur) return null;
    const milieu = (meilleur.debut + (meilleur.longueur - 1) / 2) % SEGMENTS;
    return (milieu / SEGMENTS) * 360;
  });

  /** Libellé de la direction (8 directions). */
  readonly directionTexte = computed(() => {
    const a = this.cible();
    if (a === null) return null;
    const noms = [
      'Tournez lentement la tête à droite',
      'Tournez lentement la tête en bas à droite',
      'Baissez lentement la tête',
      'Tournez lentement la tête en bas à gauche',
      'Tournez lentement la tête à gauche',
      'Tournez lentement la tête en haut à gauche',
      'Levez lentement la tête',
      'Tournez lentement la tête en haut à droite',
    ];
    return noms[Math.round(a / 45) % 8];
  });

  /** Les 60 traits de l'anneau (le trait 0 est à droite, sens des aiguilles d'une montre). */
  readonly segments = Array.from({ length: SEGMENTS }, (_, i) => {
    const a = (i / SEGMENTS) * 2 * Math.PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { i, x1: 160 + 136 * c, y1: 160 + 136 * s, x2: 160 + 152 * c, y2: 160 + 152 * s };
  });

  readonly consigne = computed(() => {
    switch (this.etape()) {
      case 'chargement':
        return 'Préparation de la caméra…';
      case 'cadrage':
        return this.message() || 'Placez votre visage dans le cercle';
      case 'scan': {
        const d = this.directionTexte();
        return this.message() || d || 'Bougez lentement la tête pour compléter le cercle';
      }
      case 'clignement':
        return this.message() || 'Regardez la caméra';
      case 'termine':
        return this.mode() === 'inscription' ? 'Face ID est configuré' : 'Visage capturé';
      default:
        return this.message() || 'Caméra indisponible';
    }
  });

  private flux: MediaStream | null = null;
  private actif = false;
  private prisesFace: number[][] = [];
  private prisesAngle = new Map<number, number[]>();
  private sansVisage = 0;
  /** Connexion : signatures des dernières images de face. */
  private imagesFace: number[][] = [];
  private sombre = false;
  private erreurAnalyse: string | null = null;

  constructor() {
    // Affichée au niveau de la page : un parent avec flou, filtre ou transformation (fenêtre de
    // confirmation, carte animée) enfermerait sinon la caméra dans son cadre.
    afterNextRender(() => document.body.appendChild(this.hote.nativeElement));
    effect(() => {
      if (this.ouvert()) queueMicrotask(() => this.demarrer());
      else this.arreter();
    });
  }

  async demarrer(): Promise<void> {
    this.arreter();
    this.etape.set('chargement');
    this.message.set('');
    this.remplis.set(new Array(SEGMENTS).fill(false));
    this.prisesFace = [];
    this.prisesAngle.clear();
    this.sansVisage = 0;
    this.sombre = false;
    this.erreurAnalyse = null;
    this.imagesFace = [];
    try {
      const [flux] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }),
        this.visage.prechauffer(),
      ]);
      this.flux = flux;
      const v = this.video()?.nativeElement;
      if (!v || !this.ouvert()) {
        this.arreter();
        return;
      }
      v.srcObject = flux;
      await v.play();
      this.etape.set(this.mode() === 'inscription' ? 'cadrage' : 'clignement');
      this.actif = true;
      void this.boucle();
    } catch (e) {
      this.arreter();
      this.etape.set('erreur');
      const nom = (e as DOMException)?.name;
      this.message.set(
        nom === 'NotAllowedError'
          ? 'Accès à la caméra refusé : autorisez la caméra dans le navigateur'
          : nom === 'NotFoundError'
            ? 'Aucune caméra trouvée sur cet appareil'
            : 'Caméra indisponible',
      );
    }
  }

  fermer(): void {
    this.arreter();
    this.annule.emit();
  }

  ngOnDestroy(): void {
    this.arreter();
    this.hote.nativeElement.remove();
  }

  private arreter(): void {
    this.actif = false;
    this.flux?.getTracks().forEach((t) => t.stop());
    this.flux = null;
    const v = this.video()?.nativeElement;
    if (v) v.srcObject = null;
  }

  private async boucle(): Promise<void> {
    while (this.actif) {
      const v = this.video()?.nativeElement;
      if (!v) break;
      let a: AnalyseVisage | null = null;
      try {
        a = await this.visage.analyser(v);
        this.erreurAnalyse = null;
      } catch (e) {
        // Erreur réelle (pas « aucun visage ») : affichée au lieu d'un faux « visage non détecté »
        console.error('Face ID : analyse impossible', e);
        this.erreurAnalyse = 'Analyse du visage impossible sur ce navigateur : essayez Chrome ou Edge à jour';
        a = null;
      }
      if (!this.actif) break;
      this.tic.update((x) => (x + 1) % SEGMENTS);
      if (!a) {
        // Sans visage depuis un moment : vérifie la lumière pour donner le bon conseil
        this.sansVisage++;
        if (this.erreurAnalyse) {
          this.message.set(this.erreurAnalyse);
        } else if (this.sansVisage % 8 === 0 && this.visage.luminosite(v) < 60) {
          this.message.set('Image trop sombre : allumez la lumière ou placez-vous face à une fenêtre');
          this.sombre = true;
        }
      } else {
        this.sansVisage = 0;
        this.sombre = false;
      }
      if (this.mode() === 'inscription') this.inscription(a);
      else this.connexion(a);
      // Pas de pause à la connexion (plus rapide) ; courte pause à l'inscription (laisse bouger la tête)
      await new Promise((r) => setTimeout(r, this.mode() === 'connexion' ? 0 : 40));
    }
  }

  /** Visage bien placé : assez grand et au centre. */
  private centre(a: AnalyseVisage): string | null {
    const cx = a.cadre.x + a.cadre.largeur / 2;
    const cy = a.cadre.y + a.cadre.hauteur / 2;
    if (a.cadre.largeur < 0.14) return 'Approchez-vous un peu';
    if (a.cadre.largeur > 0.8) return 'Éloignez-vous un peu';
    if (Math.abs(cx - 0.5) > 0.27 || Math.abs(cy - 0.5) > 0.27) return 'Placez votre visage dans le cercle';
    return null;
  }

  private inscription(a: AnalyseVisage | null): void {
    if (!a) {
      if (!this.sombre && !this.erreurAnalyse) this.message.set('Aucun visage détecté : regardez la caméra');
      if (this.etape() === 'scan') this.etape.set('cadrage');
      return;
    }
    const probleme = this.centre(a);
    if (probleme && a.inclinaison < INCLINAISON_MIN) {
      this.message.set(probleme);
      return;
    }
    this.message.set('');
    if (a.inclinaison < INCLINAISON_MIN) {
      // De face : quelques signatures de référence
      if (this.prisesFace.length < PRISES_FACE) this.prisesFace.push(a.signature);
      if (this.etape() === 'cadrage' && this.prisesFace.length >= 1) this.etape.set('scan');
      return;
    }
    if (this.etape() !== 'scan') return;
    // Tête tournée : remplit les traits autour de la direction, garde une signature par huitième de cercle
    const angle = ((a.angle % 360) + 360) % 360;
    const centreSegment = Math.round((angle / 360) * SEGMENTS) % SEGMENTS;
    const r = [...this.remplis()];
    for (let k = -4; k <= 4; k++) r[(centreSegment + k + SEGMENTS) % SEGMENTS] = true;
    this.remplis.set(r);
    const huitieme = Math.floor(angle / 45);
    if (!this.prisesAngle.has(huitieme)) this.prisesAngle.set(huitieme, a.signature);
    if (this.progression() >= 92 && this.prisesFace.length >= PRISES_FACE) {
      this.remplis.set(new Array(SEGMENTS).fill(true));
      this.etape.set('termine');
      this.arreter();
      this.inscrit.emit([...this.prisesFace, ...this.prisesAngle.values()]);
    }
  }

  private connexion(a: AnalyseVisage | null): void {
    if (!a) {
      if (!this.sombre && !this.erreurAnalyse) this.message.set('Aucun visage détecté : regardez la caméra');
      return;
    }
    const probleme = this.centre(a);
    if (probleme) {
      this.message.set(probleme);
      return;
    }
    this.message.set('');
    // Reconnaissance immédiate : 2 images de face suffisent (moyennées par le serveur)
    if (a.inclinaison >= INCLINAISON_MIN * 1.5) {
      this.message.set('Regardez la caméra de face');
      return;
    }
    this.imagesFace = [...this.imagesFace.slice(-1), a.signature];
    this.remplis.set(Array.from({ length: SEGMENTS }, (_, i) => i < this.imagesFace.length * 30));
    if (this.imagesFace.length >= 2) {
      this.remplis.set(new Array(SEGMENTS).fill(true));
      this.etape.set('termine');
      this.arreter();
      this.reconnu.emit(this.imagesFace);
    }
  }
}
