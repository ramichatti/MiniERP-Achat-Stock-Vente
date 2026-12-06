import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SANS_NOTIFICATION } from '../../core/auth.interceptor';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LangueComponent } from '../../shared/langue.component';
import { LogoComponent } from '../../shared/logo.component';
import { ThemeComponent } from '../../shared/theme.component';

type Etape = 'email' | 'code' | 'nouveau';

function identiques(groupe: AbstractControl): ValidationErrors | null {
  const a = groupe.get('motDePasse')?.value;
  const b = groupe.get('confirmation')?.value;
  return a && b && a !== b ? { differents: true } : null;
}

/**
 * Mot de passe oublié, en trois étapes sur la même page :
 * 1. nom d'utilisateur ou email du compte → un code à 6 chiffres est envoyé ;
 * 2. saisie du code ;
 * 3. nouveau mot de passe, puis retour à la connexion.
 */
@Component({
  selector: 'dc-mot-de-passe-oublie',
  imports: [TPipe, ReactiveFormsModule, RouterLink, LogoComponent, LangueComponent, ThemeComponent],
  templateUrl: './mot-de-passe-oublie.component.html',
  styleUrl: './login.component.scss',
})
export class MotDePasseOublieComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly etape = signal<Etape>('email');
  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly tentative = signal(false);
  readonly afficher = signal(false);
  /** « Renvoyer le code » désactivé quelques secondes après un envoi. */
  readonly attente = signal(0);
  private minuterie?: ReturnType<typeof setInterval>;

  readonly formEmail = this.fb.group({ email: ['', [Validators.required, Validators.maxLength(120)]] });
  readonly formCode = this.fb.group({ code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]] });
  readonly formMdp = this.fb.group(
    {
      motDePasse: ['', [Validators.required, Validators.minLength(6)]],
      confirmation: ['', Validators.required],
    },
    { validators: identiques },
  );

  private readonly valeursMdp = toSignal(this.formMdp.valueChanges, { initialValue: this.formMdp.getRawValue() });
  readonly assezLong = computed(() => (this.valeursMdp().motDePasse ?? '').length >= 6);

  /** Nom d'utilisateur ou email saisi à l'étape 1 (envoyé aux étapes suivantes). */
  readonly email = signal('');
  /** Adresse e-mail du compte (masquée) à laquelle le code a été envoyé. */
  readonly emailEnvoi = signal('');
  private get ctx(): HttpContext {
    return new HttpContext().set(SANS_NOTIFICATION, true);
  }

  constructor() {
    // Le message d'erreur disparaît dès que l'utilisateur corrige sa saisie
    const effacer = () => this.erreur.set(null);
    this.formEmail.valueChanges.pipe(takeUntilDestroyed()).subscribe(effacer);
    this.formCode.valueChanges.pipe(takeUntilDestroyed()).subscribe(effacer);
    this.formMdp.valueChanges.pipe(takeUntilDestroyed()).subscribe(effacer);
    inject(DestroyRef).onDestroy(() => clearInterval(this.minuterie));
  }

  invalideEmail(): boolean {
    const c = this.formEmail.controls.email;
    return c.invalid && (this.tentative() || (c.touched && c.dirty));
  }

  invalideCode(): boolean {
    const c = this.formCode.controls.code;
    return c.invalid && (this.tentative() || (c.touched && c.dirty && c.value.length >= 6));
  }

  invalideMdp(champ: 'motDePasse' | 'confirmation'): boolean {
    const c = this.formMdp.controls[champ];
    const touche = this.tentative() || (c.touched && c.dirty);
    if (champ === 'confirmation') return touche && (c.invalid || this.formMdp.hasError('differents'));
    return touche && c.invalid;
  }

  /** Étape 1 (et « Renvoyer le code ») : envoie le code à l'email. */
  envoyerCode(): void {
    if (this.formEmail.invalid) {
      this.tentative.set(true);
      this.focus('email');
      return;
    }
    const email = this.formEmail.getRawValue().email.trim();
    this.lancer(this.auth.motDePasseOublie(email, this.ctx), (reponse) => {
      this.email.set(email);
      this.emailEnvoi.set(reponse.email);
      this.formCode.reset();
      this.aller('code', 'code');
      this.demarrerAttente();
      this.toast.success(t('Code envoyé à {email}', { email: reponse.email }));
    });
  }

  /** Étape 2 : vérifie le code. */
  verifierCode(): void {
    if (this.formCode.invalid) {
      this.tentative.set(true);
      this.focus('code');
      return;
    }
    this.lancer(this.auth.verifierCode(this.email(), this.code(), this.ctx), () => this.aller('nouveau', 'motDePasse'));
  }

  /** Étape 3 : enregistre le nouveau mot de passe. */
  enregistrer(): void {
    if (this.formMdp.invalid) {
      this.tentative.set(true);
      this.focus(this.formMdp.controls.motDePasse.invalid ? 'motDePasse' : 'confirmation');
      return;
    }
    const mdp = this.formMdp.getRawValue().motDePasse;
    this.lancer(this.auth.reinitialiserMotDePasse(this.email(), this.code(), mdp, this.ctx), () => {
      this.toast.success(t('Mot de passe modifié : connectez-vous avec le nouveau mot de passe.'));
      this.router.navigate(['/login']);
    });
  }

  /** Garde seulement les chiffres du code (collage « 123 456 » accepté). */
  nettoyerCode(): void {
    const c = this.formCode.controls.code;
    const propre = c.value.replace(/\D/g, '').slice(0, 6);
    if (propre !== c.value) c.setValue(propre);
    if (propre.length === 6) this.verifierCode();
  }

  /** Revenir à l'étape précédente. */
  retour(): void {
    this.erreur.set(null);
    this.tentative.set(false);
    this.aller(this.etape() === 'nouveau' ? 'code' : 'email', this.etape() === 'nouveau' ? 'code' : 'email');
  }

  private code(): string {
    return this.formCode.getRawValue().code;
  }

  private lancer<T>(requete: Observable<T>, ok: (reponse: T) => void): void {
    this.chargement.set(true);
    this.erreur.set(null);
    requete.subscribe({
      next: (reponse) => {
        this.chargement.set(false);
        this.tentative.set(false);
        ok(reponse);
      },
      error: (err: HttpErrorResponse) => {
        this.chargement.set(false);
        this.erreur.set(
          err.status === 0
            ? t('Serveur injoignable : démarrez le backend Spring Boot (port 8080).')
            : (err.error?.message ?? t('Une erreur est survenue. Veuillez réessayer.')),
        );
        // Code annulé (trop d'essais) ou expiré pendant la saisie du mot de passe : on revient au code
        if (this.etape() === 'nouveau' && err.status === 400) this.aller('code', 'code');
      },
    });
  }

  private aller(etape: Etape, champ: string): void {
    this.etape.set(etape);
    this.focus(champ);
  }

  private focus(id: string): void {
    setTimeout(() => document.getElementById(id)?.focus());
  }

  private demarrerAttente(): void {
    clearInterval(this.minuterie);
    this.attente.set(30);
    this.minuterie = setInterval(() => {
      this.attente.update((n) => n - 1);
      if (this.attente() <= 0) clearInterval(this.minuterie);
    }, 1000);
  }
}
