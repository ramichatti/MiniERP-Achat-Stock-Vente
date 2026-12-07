import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { t } from '../core/i18n/i18n';
import { TPipe } from '../core/i18n/t.pipe';
import { AuthService } from '../core/services/auth.service';
import { ConfirmationAdminService } from '../core/services/confirmation-admin.service';
import { AvatarComponent } from './avatar.component';
import { LogoComponent } from './logo.component';
import { ApplicationService } from '../core/services/application.service';
import { VisageService } from '../core/services/visage.service';
import { FaceIdCameraComponent } from './faceid-camera.component';

/**
 * Fenêtre « Confirmer votre identité » : l'administrateur saisit à nouveau son mot de passe
 * avant d'ouvrir les pages Utilisateurs et Paramètres de l'application.
 * Placée à la racine de l'application pour s'afficher aussi à l'ouverture directe d'une de ces pages.
 */
@Component({
  selector: 'dc-confirmation-admin',
  imports: [LogoComponent, TPipe, AvatarComponent, FaceIdCameraComponent],
  template: `
    @if (confirmation.ouverte()) {
      <div class="voile" [class.camera]="camera()" (mousedown)="annuler()">
        <div class="carte" role="dialog" aria-modal="true" aria-labelledby="conf-titre" (mousedown)="$event.stopPropagation()"
          (keydown.escape)="annuler()">
          <!-- Logo et nom de l'application, comme la page de connexion -->
          <div class="marque">
            <dc-logo [taille]="32" />
            <span class="marque-nom">{{ app.nom() }}</span>
            <button type="button" class="fermer" (click)="annuler()" [attr.aria-label]="'Annuler' | t"><i class="bi bi-x-lg"></i></button>
          </div>

          @if (auth.utilisateur(); as moi) {
            <div class="compte">
              <dc-avatar [utilisateurId]="moi.id" [photoVersion]="moi.photoVersion" [nom]="moi.nomComplet" [taille]="36" />
              <span class="compte-ident">
                <strong>{{ moi.nomComplet }}</strong>
                <span>{{ moi.email || moi.username }}</span>
              </span>
              <span class="compte-role"><i class="bi bi-shield-check"></i> {{ 'Administrateur' | t }}</span>
            </div>
          }

          <form id="form-confirmation-admin" (submit)="$event.preventDefault(); valider()" novalidate>
            <h1 id="conf-titre">{{ (mdpApp() ? 'Afficher le mot de passe d’application' : 'Confirmer votre identité') | t }}</h1>
            <p class="sous-titre">
              {{ (mdpApp()
                ? 'Information sensible : saisissez le mot de passe de votre compte pour afficher le mot de passe d’application.'
                : 'Espace réservé à l’administrateur. Pour votre sécurité, saisissez à nouveau le mot de passe de votre compte.') | t }}
            </p>

            @if (erreur()) {
              <div class="erreur" id="conf-erreur" role="alert"><i class="bi bi-exclamation-circle-fill"></i> {{ erreur() }}</div>
            }

            <label class="champ-label" for="conf-mdp">{{ 'Mot de passe' | t }}</label>
            <div class="champ" [class.invalide]="!!erreur()">
              <i class="bi bi-lock champ-icone" aria-hidden="true"></i>
              <input
                #champ
                id="conf-mdp"
                [type]="visible() ? 'text' : 'password'"
                autocomplete="current-password"
                [placeholder]="'Mot de passe de votre compte' | t"
                [value]="motDePasse()"
                (input)="motDePasse.set(champ.value); erreur.set(null)"
                (keyup)="majuscules.set($any($event).getModifierState?.('CapsLock') ?? false)"
                [attr.aria-invalid]="!!erreur()"
                [attr.aria-describedby]="erreur() ? 'conf-erreur' : null"
              />
              <button
                type="button"
                class="oeil"
                (click)="visible.set(!visible())"
                [attr.aria-label]="(visible() ? 'Masquer le mot de passe' : 'Afficher le mot de passe') | t"
                [title]="(visible() ? 'Masquer le mot de passe' : 'Afficher le mot de passe') | t"
              >
                <i class="bi" [class.bi-eye]="!visible()" [class.bi-eye-slash]="visible()"></i>
              </button>
            </div>
            @if (majuscules()) {
              <div class="champ-info" role="status"><i class="bi bi-capslock-fill"></i> {{ 'Verrouillage des majuscules activé' | t }}</div>
            }

            <p class="note">
              <i class="bi" [class.bi-clock-history]="!mdpApp()" [class.bi-eye-slash]="mdpApp()"></i>
              {{ (mdpApp() ? 'Le mot de passe d’application sera masqué automatiquement après 30 secondes.' : 'Il ne vous sera pas redemandé pendant 15 minutes.') | t }}
            </p>

            <div class="actions">
              <button class="secondaire" type="button" (click)="annuler()">{{ 'Annuler' | t }}</button>
              <button class="valider" type="submit" [disabled]="!motDePasse() || envoi()" [attr.aria-busy]="envoi()">
                @if (envoi()) {
                  <span class="roue" aria-hidden="true"></span> {{ 'Vérification…' | t }}
                } @else {
                  {{ (mdpApp() ? 'Afficher' : 'Confirmer') | t }}
                }
              </button>
            </div>
          </form>

          <!-- Ou Face ID : le visage de l'administrateur remplace le mot de passe -->
          @if (faceIdPossible()) {
            <div class="ou"><span>{{ 'ou' | t }}</span></div>
            <button class="faceid" type="button" (click)="erreur.set(null); camera.set(true)" [disabled]="envoi()">
              <i class="bi bi-person-bounding-box" aria-hidden="true"></i> {{ 'Confirmer avec Face ID' | t }}
            </button>
          }
        </div>
      </div>
      <!-- Caméra hors de la fenêtre : le flou du voile enfermerait sinon la caméra dans le cadre de la fenêtre -->
      @if (faceIdPossible()) {
        <dc-faceid-camera [ouvert]="camera()" mode="connexion" (reconnu)="validerVisage($event)" (annule)="camera.set(false)" />
      }
    }
  `,
  styles: `
    /* Caméra Face ID ouverte : seule la caméra reste visible */
    .voile.camera .carte { visibility: hidden; }
    .voile {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: 16px;
      background: rgba(0, 0, 0, 0.42);
      backdrop-filter: blur(2px);
      animation: fondu 0.15s ease;
    }
    /* Carte carrée, comme la page de connexion */
    .carte {
      width: 100%;
      max-width: 440px;
      padding: 36px 44px 32px;
      background: var(--bc-surface);
      color: var(--bc-text);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
      animation: monte 0.18s ease;
    }
    :host-context(html[data-theme='sombre']) .carte {
      border: 1px solid var(--bc-border);
    }
    .marque {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 18px;
    }
    .marque-nom {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      color: var(--bc-muted);
      font-size: 15px;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .fermer {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      margin-inline-end: -10px;
      border: none;
      background: transparent;
      color: var(--bc-muted);
      cursor: pointer;
    }
    .fermer:hover {
      background: var(--bc-hover);
      color: var(--bc-text);
    }
    /* Compte : pastille comme l'identifiant affiché après la saisie de l'e-mail */
    .compte {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 18px;
      padding: 8px 10px;
      border: 1px solid var(--bc-border);
      background: var(--bc-bg);
    }
    .compte-avatar {
      display: grid;
      flex: none;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--bc-accent);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
    }
    .compte-ident {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      line-height: 1.3;
    }
    .compte-ident strong {
      overflow: hidden;
      font-size: 13.5px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .compte-ident span {
      overflow: hidden;
      color: var(--bc-muted);
      font-size: 12px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .compte-role {
      display: inline-flex;
      flex: none;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--bc-accent-light);
      color: var(--bc-accent-hover);
      font-size: 11.5px;
      font-weight: 600;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      line-height: 1.3;
    }
    .sous-titre {
      margin: 6px 0 4px;
      color: var(--bc-text-2);
      font-size: 13.5px;
      line-height: 1.5;
    }
    .erreur {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: 10px 0 0;
      color: var(--bc-red);
      font-size: 13.5px;
    }
    .erreur i {
      margin-top: 2px;
    }
    /* Champ souligné, comme la page de connexion */
    .champ-label {
      display: block;
      margin: 18px 0 2px;
      color: var(--bc-text-2);
      font-size: 13px;
      font-weight: 600;
    }
    .champ {
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--bc-input-border);
      transition: border-color 0.1s ease;
    }
    .champ:hover {
      border-bottom-color: var(--bc-text-2);
    }
    .champ:focus-within {
      margin-bottom: -1px;
      border-bottom: 2px solid var(--bc-accent);
    }
    .champ.invalide,
    .champ.invalide:focus-within {
      border-bottom-color: var(--bc-red);
    }
    .champ-icone {
      color: var(--bc-muted-2);
      font-size: 15px;
    }
    .champ input {
      flex: 1;
      min-width: 0;
      height: 38px;
      padding: 0;
      border: none;
      outline: none;
      background: transparent;
      color: var(--bc-text);
      font: inherit;
      font-size: 15px;
    }
    .champ input::placeholder {
      color: var(--bc-muted-2);
    }
    .oeil {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      color: var(--bc-muted);
      cursor: pointer;
    }
    .oeil:hover {
      color: var(--bc-text);
    }
    .oeil:focus-visible {
      outline: 1px solid var(--bc-text);
    }
    .champ-info {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 6px;
      color: var(--bc-amber);
      font-size: 12.5px;
    }
    .note {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 14px 0 0;
      color: var(--bc-muted);
      font-size: 12.5px;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 26px;
    }
    .valider,
    .secondaire {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 108px;
      height: 34px;
      padding: 0 16px;
      border-radius: 2px;
      font: inherit;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .valider {
      border: none;
      background: var(--bc-accent);
      color: #fff;
    }
    .valider:hover:not(:disabled) {
      background: var(--bc-accent-hover);
    }
    .valider:disabled {
      opacity: 0.55;
      cursor: default;
    }
    .secondaire {
      border: 1px solid var(--bc-border-strong, var(--bc-border));
      background: var(--bc-surface);
      color: var(--bc-text);
    }
    .secondaire:hover {
      background: var(--bc-hover);
    }
    .valider:focus-visible,
    .secondaire:focus-visible {
      outline: 2px solid var(--bc-text);
      outline-offset: 2px;
    }
    .roue {
      width: 14px;
      height: 14px;
      border: 2px solid currentColor;
      border-inline-end-color: transparent;
      border-radius: 50%;
      animation: tour 0.7s linear infinite;
    }
    @keyframes tour {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes fondu {
      from {
        opacity: 0;
      }
    }
    @keyframes monte {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    @media (max-width: 480px) {
      .carte {
        padding: 28px 22px 24px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .voile,
      .carte {
        animation: none;
      }
    }
    .ou {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 16px 0 10px;
      color: var(--bc-muted);
      font-size: 12.5px;
    }
    .ou::before,
    .ou::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--bc-border);
    }
    .faceid {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      width: 100%;
      height: 38px;
      border: 1px solid var(--bc-input-border, var(--bc-border));
      border-radius: 2px;
      background: var(--bc-surface);
      color: var(--bc-text);
      font: inherit;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .faceid i { color: var(--bc-accent); font-size: 18px; }
    .faceid:hover:not(:disabled) { border-color: var(--bc-accent); background: var(--bc-accent-soft); }
    .faceid:disabled { opacity: 0.7; cursor: progress; }
  `,
})
export class ConfirmationAdminComponent {
  readonly confirmation = inject(ConfirmationAdminService);
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  /** Fenêtre ouverte par l'œil du mot de passe d'application (texte adapté). */
  readonly mdpApp = computed(() => this.confirmation.motif() === 'mdp-app');
  readonly majuscules = signal(false);

  readonly motDePasse = signal('');
  readonly visible = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly envoi = signal(false);
  /** Face ID : module actif et visage enregistré pour cet administrateur. */
  private readonly visages = inject(VisageService);
  readonly camera = signal(false);
  readonly faceIdPossible = computed(() => this.app.moduleActif('FACEID') && this.visages.configure() === true);
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');

  constructor() {
    // Chaque ouverture repart d'un champ vide, avec le curseur dedans
    effect(() => {
      if (!this.confirmation.ouverte()) return;
      untracked(() => {
        this.camera.set(false);
        // État Face ID pas encore connu (fenêtre ouverte avant la barre du haut) : on le demande
        if (this.app.moduleActif('FACEID') && this.visages.configure() === null) {
          this.visages.etat().subscribe({ error: () => this.visages.configure.set(false) });
        }
        this.motDePasse.set('');
        this.visible.set(false);
        this.erreur.set(null);
        this.envoi.set(false);
        this.majuscules.set(false);
      });
      setTimeout(() => this.champ()?.nativeElement.focus());
    });
  }

  valider(): void {
    const motDePasse = this.motDePasse();
    if (!motDePasse || this.envoi()) return;
    this.envoi.set(true);
    this.confirmation.confirmer(motDePasse).subscribe({
      next: () => this.envoi.set(false),
      error: (err: HttpErrorResponse) => {
        this.envoi.set(false);
        // Session expirée : l'intercepteur renvoie vers la connexion
        if (err.status === 401) {
          this.annuler();
          return;
        }
        this.erreur.set(
          err.status === 0
            ? t('Serveur injoignable : vérifiez que le backend DarCraft est démarré (port 8080).')
            : (err.error?.message ?? t('Une erreur est survenue. Veuillez réessayer.')),
        );
        // Mot de passe sélectionné : il suffit de le retaper
        setTimeout(() => this.champ()?.nativeElement.select());
      },
    });
  }

  /** Signatures du visage reçues de la caméra : le serveur les compare au visage de l'administrateur. */
  validerVisage(signatures: number[][]): void {
    this.envoi.set(true);
    this.confirmation.confirmerParVisage(signatures).subscribe({
      next: () => {
        this.envoi.set(false);
        this.camera.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.envoi.set(false);
        this.camera.set(false);
        if (err.status === 401) {
          this.annuler();
          return;
        }
        this.erreur.set(
          err.status === 0
            ? t('Serveur injoignable : vérifiez que le backend DarCraft est démarré (port 8080).')
            : (err.error?.message ?? t('Une erreur est survenue. Veuillez réessayer.')),
        );
      },
    });
  }

  annuler(): void {
    this.camera.set(false);
    if (this.confirmation.ouverte()) this.confirmation.annuler();
  }
}
