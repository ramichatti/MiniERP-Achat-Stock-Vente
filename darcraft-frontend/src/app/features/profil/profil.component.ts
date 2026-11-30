import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { initiales } from '../../core/utils';
import { FasttabComponent } from '../../shared/bc.components';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { ApplicationService } from '../../core/services/application.service';
import { LangueComponent } from '../../shared/langue.component';

function identiques(groupe: AbstractControl): ValidationErrors | null {
  const a = groupe.get('nouveau')?.value;
  const b = groupe.get('confirmation')?.value;
  return a && b && a !== b ? { differents: true } : null;
}

@Component({
  selector: 'dc-profil',
  imports: [TPipe, ReactiveFormsModule, DatePipe, FasttabComponent, LangueComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Paramètres' | t }}</div>
        <div class="bc-title"><h1>{{ 'Mes paramètres' | t }}</h1></div>
      </div>
      <div class="cmdbar">
        <button class="cmd" type="submit" form="form-mdp" [disabled]="enregistrement()"><i class="bi bi-key"></i> {{ 'Changer le mot de passe' | t }}</button>
      </div>

      @if (auth.utilisateur(); as u) {
        <div class="bc-main" style="max-width: 1100px">
          <dc-fasttab titre="Utilisateur" [resume]="u.nomComplet">
            <div class="flex gap-2" style="margin-bottom: 10px">
              <span class="avatar" style="width: 56px; height: 56px; font-size: 19px">{{ initiales(u.nomComplet) }}</span>
              <div>
                <div style="font-size: 18px; font-weight: 600">{{ u.nomComplet }}</div>
                <div class="text-muted">{{ u.role === 'ADMIN' ? 'Administrateur' : 'Employé' }}</div>
              </div>
            </div>
            <div class="bc-fields">
              <div class="bc-field"><span class="lbl">{{ 'Nom d’utilisateur' | t }}</span><span class="val ro mono">{{ u.username }}</span></div>
              <div class="bc-field"><span class="lbl">{{ 'E-mail' | t }}</span><span class="val ro">{{ u.email }}</span></div>
              <div class="bc-field"><span class="lbl">{{ 'Téléphone' | t }}</span><span class="val ro">{{ u.telephone ?? '' }}</span></div>
              <div class="bc-field"><span class="lbl">{{ 'Compte créé le' | t }}</span><span class="val ro">{{ u.createdAt | date: 'dd/MM/yyyy' }}</span></div>
              <div class="bc-field"><span class="lbl">{{ 'Société' | t }}</span><span class="val ro">{{ 'Boutique {nom}' | t: { nom: app.nom() } }}</span></div>
              <div class="bc-field">
                <span class="lbl">{{ 'Langue / Région' | t }}</span>
                <div class="val"><dc-langue /> <span class="text-muted small" style="margin-left: 8px">{{ 'Dinar tunisien (TND)' | t }}</span></div>
              </div>
            </div>
          </dc-fasttab>

          <dc-fasttab titre="Mot de passe">
            <form [formGroup]="form" (ngSubmit)="changer()" id="form-mdp">
              <div class="bc-fields">
                <div class="bc-field">
                  <span class="lbl">{{ 'Mot de passe actuel' | t }}</span>
                  <div class="val"><input class="input" type="password" formControlName="ancien" autocomplete="current-password" /></div>
                </div>
                <div></div>
                <div class="bc-field">
                  <span class="lbl">{{ 'Nouveau mot de passe' | t }}</span>
                  <div class="val">
                    <input class="input" type="password" formControlName="nouveau" autocomplete="new-password" />
                    @if (form.controls.nouveau.touched && form.controls.nouveau.invalid) { <div class="field-error">{{ '6 caractères minimum' | t }}</div> }
                  </div>
                </div>
                <div class="bc-field">
                  <span class="lbl">{{ 'Confirmer' | t }}</span>
                  <div class="val">
                    <input class="input" type="password" formControlName="confirmation" autocomplete="new-password" />
                    @if (form.errors?.['differents'] && form.controls.confirmation.touched) { <div class="field-error">{{ 'Les mots de passe ne correspondent pas' | t }}</div> }
                  </div>
                </div>
              </div>
              <button class="btn btn-primary mt-3" type="submit" [disabled]="enregistrement()">{{ 'Changer le mot de passe' | t }}</button>
            </form>
          </dc-fasttab>
        </div>
      }
    </div>
  `,
})
export class ProfilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  readonly initiales = initiales;
  readonly enregistrement = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      ancien: ['', Validators.required],
      nouveau: ['', [Validators.required, Validators.minLength(6)]],
      confirmation: ['', Validators.required],
    },
    { validators: identiques },
  );

  changer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { ancien, nouveau } = this.form.getRawValue();
    this.enregistrement.set(true);
    this.auth.changerMotDePasse(ancien, nouveau).subscribe({
      next: () => {
        this.toast.success(t('Mot de passe modifié'));
        this.form.reset();
        this.enregistrement.set(false);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
