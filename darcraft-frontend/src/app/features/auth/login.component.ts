import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { t } from '../../core/i18n/i18n';
import { LangueComponent } from '../../shared/langue.component';
import { LogoComponent } from '../../shared/logo.component';
import { TPipe } from '../../core/i18n/t.pipe';

@Component({
  selector: 'dc-login',
  imports: [TPipe, ReactiveFormsModule, LogoComponent, LangueComponent],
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
  readonly annee = new Date().getFullYear();

  readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  constructor() {
    // Le message d'erreur disparaît dès que l'utilisateur corrige sa saisie
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erreur.set(null));
  }

  /** Champ en erreur (après que l'utilisateur l'a quitté ou a tenté de se connecter). */
  invalide(champ: 'username' | 'password'): boolean {
    const c = this.form.controls[champ];
    return c.touched && c.invalid;
  }

  /** Avertit si le verrouillage des majuscules est actif pendant la saisie du mot de passe. */
  verifierMajuscules(e: KeyboardEvent): void {
    this.majuscules.set(e.getModifierState?.('CapsLock') ?? false);
  }

  connecter(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      // Place le curseur sur le premier champ à compléter
      const premier = this.form.controls.username.invalid ? 'username' : 'password';
      document.getElementById(premier)?.focus();
      return;
    }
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
