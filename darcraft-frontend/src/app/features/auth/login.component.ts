import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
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

  /** Avertit si le verrouillage des majuscules est actif pendant la saisie du mot de passe. */
  verifierMajuscules(e: KeyboardEvent): void {
    this.majuscules.set(e.getModifierState?.('CapsLock') ?? false);
  }

  readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  connecter(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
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
        this.erreur.set(
          err.status === 0
            ? t('Serveur injoignable : démarrez le backend Spring Boot (port 8080).')
            : (err.error?.message ?? t('Connexion impossible')),
        );
      },
    });
  }
}
