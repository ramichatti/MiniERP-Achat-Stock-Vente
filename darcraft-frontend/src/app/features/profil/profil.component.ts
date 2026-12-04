import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { initiales } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { ApplicationService } from '../../core/services/application.service';
import { LangueComponent } from '../../shared/langue.component';

function identiques(groupe: AbstractControl): ValidationErrors | null {
  const a = groupe.get('nouveau')?.value;
  const b = groupe.get('confirmation')?.value;
  return a && b && a !== b ? { differents: true } : null;
}

/** Ce que chaque rôle peut faire dans l'application (FactBox « Accès »). */
const ACCES = {
  ADMIN: ['Tableau de bord', 'Ventes', 'Achats et fournisseurs', 'Stock, casses et écritures', 'Charges et salaires', 'Reporting', 'Administration'],
  EMPLOYE: ['Ventes', 'Factures d’achat (consultation)', 'Fournisseurs', 'Articles et état du stock'],
};

/**
 * Mes paramètres : fiche de l'utilisateur connecté, présentée comme une fiche Business Central
 * (en-tête, barre d'actions, onglets repliables et volet d'informations à droite).
 */
@Component({
  selector: 'dc-profil',
  imports: [TPipe, ReactiveFormsModule, DatePipe, FasttabComponent, FactboxComponent, LangueComponent],
  template: `
    @if (auth.utilisateur(); as u) {
      <div class="bc-page">
        <div class="bc-head">
          <div class="bc-crumb">{{ 'Mes paramètres' | t }}</div>
          <div class="bc-title">
            <h1>{{ u.nomComplet }}</h1>
            <span class="bc-count">{{ (u.role === 'ADMIN' ? 'Administrateur' : 'Employé') | t }}</span>
          </div>
        </div>

        <div class="cmdbar">
          <button class="cmd" type="button" (click)="ouvrirMotDePasse()"><i class="bi bi-key"></i> {{ 'Changer le mot de passe' | t }}</button>
          <span class="cmd-sep"></span>
          <button class="cmd" type="button" (click)="auth.logout()"><i class="bi bi-box-arrow-right"></i> {{ 'Se déconnecter' | t }}</button>
        </div>

        <div class="bc-body">
          <div class="bc-main">
            <!-- ================= Général ================= -->
            <dc-fasttab titre="Général" [resume]="u.username + ' · ' + u.email">
              <div class="bc-fields">
                <div class="bc-field"><span class="lbl">{{ 'Nom complet' | t }}</span><span class="val ro">{{ u.nomComplet }}</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Rôle' | t }}</span><span class="val ro">{{ (u.role === 'ADMIN' ? 'Administrateur' : 'Employé') | t }}</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Nom d’utilisateur' | t }}</span><span class="val ro mono">{{ u.username }}</span></div>
                <div class="bc-field">
                  <span class="lbl">{{ 'État' | t }}</span>
                  <span class="val ro"><span class="etat" [class.inactif]="!u.actif">{{ (u.actif ? 'Actif' : 'Inactif') | t }}</span></span>
                </div>
                <div class="bc-field"><span class="lbl">{{ 'E-mail' | t }}</span><span class="val ro">{{ u.email }}</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Société' | t }}</span><span class="val ro">{{ app.nom() }}</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Téléphone' | t }}</span><span class="val ro">{{ u.telephone ?? '—' }}</span></div>
                @if (u.role !== 'ADMIN') {
                  <div class="bc-field"><span class="lbl">{{ 'Commission (%)' | t }}</span><span class="val ro">{{ u.tauxCommission }} %</span></div>
                }
              </div>
              <p class="note">{{ 'Pour modifier ces informations, adressez-vous à l’administrateur (Administration › Utilisateurs).' | t }}</p>
            </dc-fasttab>

            <!-- ================= Paramètres régionaux ================= -->
            <dc-fasttab titre="Paramètres régionaux" [resume]="'Français / English · TND'">
              <div class="bc-fields">
                <div class="bc-field"><span class="lbl">{{ 'Langue' | t }}</span><div class="val"><dc-langue /></div></div>
                <div class="bc-field"><span class="lbl">{{ 'Devise' | t }}</span><span class="val ro">{{ 'Dinar tunisien (TND)' | t }}</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Format de date' | t }}</span><span class="val ro mono">jj/mm/aaaa</span></div>
                <div class="bc-field"><span class="lbl">{{ 'Fuseau horaire' | t }}</span><span class="val ro">Africa/Tunis (UTC+1)</span></div>
              </div>
            </dc-fasttab>

            <!-- ================= Mot de passe ================= -->
            <dc-fasttab titre="Mot de passe" [(ouvert)]="mdpOuvert" [resume]="'••••••••'">
              <form [formGroup]="form" (ngSubmit)="changer()" id="form-mdp" novalidate>
                <div class="bc-fields">
                  <div class="bc-field">
                    <span class="lbl">{{ 'Mot de passe actuel' | t }}</span>
                    <div class="val">
                      <input id="mdp-ancien" class="input" [type]="voir() ? 'text' : 'password'" formControlName="ancien" autocomplete="current-password" />
                      @if (form.controls.ancien.touched && form.controls.ancien.invalid) { <div class="field-error">{{ 'Entrez votre mot de passe.' | t }}</div> }
                    </div>
                  </div>
                  <div class="bc-field">
                    <span class="lbl">{{ 'Afficher' | t }}</span>
                    <div class="val"><label class="voir"><input type="checkbox" [checked]="voir()" (change)="voir.set(!voir())" /> {{ 'Afficher les mots de passe' | t }}</label></div>
                  </div>
                  <div class="bc-field">
                    <span class="lbl">{{ 'Nouveau mot de passe' | t }}</span>
                    <div class="val">
                      <input class="input" [type]="voir() ? 'text' : 'password'" formControlName="nouveau" autocomplete="new-password" />
                      @if (form.controls.nouveau.value) {
                        <div class="force" [attr.data-niveau]="force()"><span></span><span></span><span></span></div>
                        <div class="force-texte">{{ libelleForce() | t }}</div>
                      }
                      @if (form.controls.nouveau.touched && form.controls.nouveau.invalid) { <div class="field-error">{{ '6 caractères minimum' | t }}</div> }
                    </div>
                  </div>
                  <div class="bc-field">
                    <span class="lbl">{{ 'Confirmer' | t }}</span>
                    <div class="val">
                      <input class="input" [type]="voir() ? 'text' : 'password'" formControlName="confirmation" autocomplete="new-password" />
                      @if (form.errors?.['differents'] && form.controls.confirmation.touched) { <div class="field-error">{{ 'Les mots de passe ne correspondent pas' | t }}</div> }
                    </div>
                  </div>
                </div>
                <div class="actions-mdp">
                  <button class="btn btn-primary" type="submit" [disabled]="enregistrement()">{{ 'Changer le mot de passe' | t }}</button>
                  <button class="btn" type="button" (click)="form.reset()">{{ 'Annuler' | t }}</button>
                </div>
              </form>
            </dc-fasttab>
          </div>

          <!-- ================= Volet d'informations ================= -->
          <aside class="factbox-pane">
            <dc-factbox titre="Utilisateur">
              <div class="carte-user">
                <span class="avatar grand">{{ initiales(u.nomComplet) }}</span>
                <div>
                  <div class="fw-600">{{ u.nomComplet }}</div>
                  <div class="text-muted small">{{ u.email }}</div>
                </div>
              </div>
              <div class="fb-row"><span>{{ 'Rôle' | t }}</span><span>{{ (u.role === 'ADMIN' ? 'Administrateur' : 'Employé') | t }}</span></div>
              <div class="fb-row"><span>{{ 'Dernière connexion' | t }}</span><span>{{ u.derniereConnexion ? (u.derniereConnexion | date: 'dd/MM/yyyy HH:mm') : '—' }}</span></div>
              <div class="fb-row"><span>{{ 'Compte créé le' | t }}</span><span>{{ u.createdAt | date: 'dd/MM/yyyy' }}</span></div>
            </dc-factbox>

            <dc-factbox titre="Accès">
              <ul class="acces">
                @for (a of acces(u.role); track a) {
                  <li><i class="bi bi-check2"></i> {{ a | t }}</li>
                }
              </ul>
            </dc-factbox>
          </aside>
        </div>
      </div>
    }
  `,
  styles: `
    .note { margin: 10px 0 0; font-size: 12.5px; color: var(--bc-muted); }
    .etat { display: inline-block; padding: 0 8px; border-radius: 2px; background: #dff6dd; color: #107c10; font-size: 12.5px; font-weight: 600; }
    .etat.inactif { background: #fde7e9; color: #a4262c; }
    .voir { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; cursor: pointer; }
    .actions-mdp { display: flex; gap: 8px; margin-top: 16px; }
    .force { display: flex; gap: 4px; margin-top: 6px; }
    .force span { flex: 1; height: 4px; background: #edebe9; }
    .force[data-niveau='1'] span:nth-child(1) { background: #a4262c; }
    .force[data-niveau='2'] span:nth-child(-n + 2) { background: #ca5010; }
    .force[data-niveau='3'] span { background: #107c10; }
    .force-texte { margin-top: 2px; font-size: 12px; color: var(--bc-muted); }
    .carte-user { display: flex; align-items: center; gap: 12px; padding: 4px 0 12px; margin-bottom: 6px; border-bottom: 1px solid var(--bc-border-2); }
    .avatar.grand { width: 48px; height: 48px; font-size: 16px; flex-shrink: 0; }
    .acces { margin: 0; padding: 0; list-style: none; font-size: 13.5px; }
    .acces li { display: flex; gap: 8px; padding: 4px 0; }
    .acces i { color: var(--bc-accent); }
  `,
})
export class ProfilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  readonly initiales = initiales;
  readonly enregistrement = signal(false);
  readonly voir = signal(false);
  readonly mdpOuvert = signal(true);
  /** ?mdp=1 (menu du profil « Changer le mot de passe ») : ouvre directement l'onglet Mot de passe. */
  readonly mdp = input<string>();

  constructor() {
    effect(() => {
      if (this.mdp()) this.ouvrirMotDePasse();
    });
  }

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      ancien: ['', Validators.required],
      nouveau: ['', [Validators.required, Validators.minLength(6)]],
      confirmation: ['', Validators.required],
    },
    { validators: identiques },
  );

  acces(role: string): string[] {
    return role === 'ADMIN' ? ACCES.ADMIN : ACCES.EMPLOYE;
  }

  /** Force du nouveau mot de passe : 1 faible, 2 moyen, 3 bon (longueur, chiffres, majuscules, symboles). */
  force(): number {
    const v = this.form.controls.nouveau.value ?? '';
    let points = 0;
    if (v.length >= 8) points++;
    if (/\d/.test(v) && /[a-zA-Z]/.test(v)) points++;
    if (/[A-Z]/.test(v) || /[^a-zA-Z0-9]/.test(v)) points++;
    return Math.max(1, points);
  }

  libelleForce(): string {
    return ['', 'Faible', 'Moyen', 'Bon'][this.force()];
  }

  /** « Changer le mot de passe » dans la barre d'actions : ouvre l'onglet et place le curseur. */
  ouvrirMotDePasse(): void {
    this.mdpOuvert.set(true);
    setTimeout(() => {
      const champ = document.getElementById('mdp-ancien');
      champ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      champ?.focus({ preventScroll: true });
    });
  }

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
