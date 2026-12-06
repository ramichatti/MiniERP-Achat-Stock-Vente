import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { t } from '../../core/i18n/i18n';
import { LangueComponent } from '../../shared/langue.component';
import { LogoComponent } from '../../shared/logo.component';
import { ThemeComponent } from '../../shared/theme.component';
import { TPipe } from '../../core/i18n/t.pipe';

@Component({
  selector: 'dc-login',
  imports: [TPipe, ReactiveFormsModule, RouterLink, LogoComponent, LangueComponent, ThemeComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly app = inject(ApplicationService);

  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly afficherMotDePasse = signal(false);
  readonly majuscules = signal(false);
  /** « Se connecter » cliqué avec un champ vide : les champs à compléter sont signalés. */
  readonly tentative = signal(false);
  readonly annee = new Date().getFullYear();

  readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  constructor() {
    // Le message d'erreur disparaît dès que l'utilisateur corrige sa saisie
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erreur.set(null));
  }

  /**
   * Champ en erreur : après une tentative de connexion, ou quand l'utilisateur l'a vidé puis quitté.
   * Quitter un champ sans rien saisir (clic sur la langue ou le mode d'affichage) ne le signale pas.
   */
  invalide(champ: 'username' | 'password'): boolean {
    const c = this.form.controls[champ];
    return c.invalid && (this.tentative() || (c.touched && c.dirty));
  }

  /** Avertit si le verrouillage des majuscules est actif pendant la saisie du mot de passe. */
  verifierMajuscules(e: KeyboardEvent): void {
    this.majuscules.set(e.getModifierState?.('CapsLock') ?? false);
  }

  connecter(): void {
    if (this.form.invalid) {
      this.tentative.set(true);
      this.form.markAllAsTouched();
      // Place le curseur sur le premier champ à compléter
      const premier = this.form.controls.username.invalid ? 'username' : 'password';
      document.getElementById(premier)?.focus();
      return;
    }
    this.tentative.set(false);
    this.chargement.set(true);
    this.erreur.set(null);
    const { username, password } = this.form.getRawValue();
    this.auth.login(username, password).subscribe({
      next: (r) => {
        this.toast.success(t('Bienvenue, {prenom} !', { prenom: r.utilisateur.prenom }));
        this.router.navigate([this.auth.accueil()]);
      },
      error: (err: HttpErrorResponse) => {
        this.chargement.set(false);
        this.form.controls.password.reset();
        document.getElementById('password')?.focus();
        this.erreur.set(
          err.status === 0
            ? t('Serveur injoignable : démarrez le backend Spring Boot (port 8080).')
            : (err.error?.message ?? t('Connexion impossible')),
        );
      },
    });
  }
}
