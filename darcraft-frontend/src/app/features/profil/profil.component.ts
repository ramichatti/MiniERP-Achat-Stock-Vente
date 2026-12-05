import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { initiales } from '../../core/utils';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { ApplicationService } from '../../core/services/application.service';
import { LangueComponent } from '../../shared/langue.component';

function identiques(groupe: AbstractControl): ValidationErrors | null {
  const a = groupe.get('nouveau')?.value;
  const b = groupe.get('confirmation')?.value;
  return a && b && a !== b ? { differents: true } : null;
}

type ChampMdp = 'ancien' | 'nouveau' | 'confirmation';

/** Ce que chaque rôle peut faire dans l'application (carte « Vos accès »). */
const ACCES: Record<'ADMIN' | 'EMPLOYE', { libelle: string; icone: string }[]> = {
  ADMIN: [
    { libelle: 'Accueil', icone: 'bi-house' },
    { libelle: 'Tableau de bord', icone: 'bi-speedometer2' },
    { libelle: 'Ventes', icone: 'bi-receipt' },
    { libelle: 'Achats et fournisseurs', icone: 'bi-bag' },
    { libelle: 'Stock, casses et écritures', icone: 'bi-box-seam' },
    { libelle: 'Charges et salaires', icone: 'bi-cash-coin' },
    { libelle: 'Power BI', icone: 'bi-bar-chart-line' },
    { libelle: 'Administration', icone: 'bi-gear' },
  ],
  EMPLOYE: [
    { libelle: 'Accueil', icone: 'bi-house' },
    { libelle: 'Ventes', icone: 'bi-receipt' },
    { libelle: 'Factures d’achat (consultation)', icone: 'bi-receipt-cutoff' },
    { libelle: 'Fournisseurs', icone: 'bi-building' },
    { libelle: 'Articles et état du stock', icone: 'bi-box-seam' },
  ],
};

/**
 * Mon profil : carte d'identité (avatar, rôle, état, repères), informations personnelles,
 * changement du mot de passe, préférences et accès du rôle.
 */
@Component({
  selector: 'dc-profil',
  imports: [TPipe, ReactiveFormsModule, DatePipe, NgTemplateOutlet, RouterLink, LangueComponent],
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.scss',
})
export class ProfilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  readonly initiales = initiales;
  readonly enregistrement = signal(false);
  /** Champs mot de passe affichés en clair (œil de chaque champ). */
  private readonly visibles = signal<ReadonlySet<ChampMdp>>(new Set());

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      ancien: ['', Validators.required],
      nouveau: ['', [Validators.required, Validators.minLength(6)]],
      confirmation: ['', Validators.required],
    },
    { validators: identiques },
  );

  acces(role: string) {
    return role === 'ADMIN' ? ACCES.ADMIN : ACCES.EMPLOYE;
  }

  visible(champ: ChampMdp): boolean {
    return this.visibles().has(champ);
  }

  basculer(champ: ChampMdp): void {
    const s = new Set(this.visibles());
    if (s.has(champ)) s.delete(champ);
    else s.add(champ);
    this.visibles.set(s);
  }

  /** Règles du nouveau mot de passe, cochées pendant la saisie (la première est obligatoire). */
  regles(): { libelle: string; ok: boolean }[] {
    const v = this.form.controls.nouveau.value ?? '';
    return [
      { libelle: '6 caractères minimum', ok: v.length >= 6 },
      { libelle: '8 caractères ou plus', ok: v.length >= 8 },
      { libelle: 'Lettres et chiffres', ok: /\d/.test(v) && /[a-zA-Z]/.test(v) },
      { libelle: 'Une majuscule ou un symbole', ok: /[A-Z]/.test(v) || /[^a-zA-Z0-9]/.test(v) },
    ];
  }

  /** Force du nouveau mot de passe : 1 faible, 2 moyen, 3 bon (longueur, chiffres, majuscules, symboles). */
  force(): number {
    return Math.max(1, this.regles().slice(1).filter((r) => r.ok).length);
  }

  libelleForce(): string {
    return ['', 'Faible', 'Moyen', 'Bon'][this.force()];
  }

  /** « Changer le mot de passe » : fait défiler jusqu'à la carte et place le curseur. */
  ouvrirMotDePasse(): void {
    setTimeout(() => {
      document.getElementById('carte-mdp')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('mdp-ancien')?.focus({ preventScroll: true });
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
        this.visibles.set(new Set());
        this.enregistrement.set(false);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
