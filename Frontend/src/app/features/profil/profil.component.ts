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
import { AvatarComponent } from '../../shared/avatar.component';
import { PhotoEditeurComponent } from '../../shared/photo-editeur.component';
import { PhotoService } from '../../core/services/photo.service';
import { EtatVisage, VisageService } from '../../core/services/visage.service';
import { FaceIdCameraComponent } from '../../shared/faceid-camera.component';
import { ConfirmService } from '../../core/services/confirm.service';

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
    { libelle: 'Déclarer une casse', icone: 'bi-heartbreak' },
  ],
};

/**
 * Mon profil : carte d'identité (avatar, rôle, état, repères), informations personnelles,
 * changement du mot de passe, préférences et accès du rôle.
 */
@Component({
  selector: 'dc-profil',
  imports: [TPipe, ReactiveFormsModule, DatePipe, NgTemplateOutlet, RouterLink, LangueComponent, AvatarComponent, PhotoEditeurComponent, FaceIdCameraComponent],
  host: { '(document:click)': 'menuPhoto.set(false)' },
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.scss',
})
export class ProfilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  readonly initiales = initiales;
  readonly enregistrement = signal(false);
  private readonly photos = inject(PhotoService);
  /** Photo choisie, en cours de recadrage (fenêtre ouverte tant qu'elle n'est pas nulle). */
  readonly fichierPhoto = signal<File | null>(null);
  readonly envoiPhoto = signal(false);
  readonly menuPhoto = signal(false);

  private readonly confirm = inject(ConfirmService);

  // Face ID par caméra
  private readonly visages = inject(VisageService);
  readonly visageEtat = signal<EtatVisage | null>(null);
  readonly cameraOuverte = signal(false);
  readonly enregistrementVisage = signal(false);

  constructor() {
    // Module Face ID désactivé dans les paramètres : carte masquée, rien à charger
    if (this.app.moduleActif('FACEID')) {
      this.visages.etat().subscribe({ next: (e) => this.visageEtat.set(e), error: () => undefined });
    }
  }

  enregistrerVisage(signatures: number[][]): void {
    this.enregistrementVisage.set(true);
    this.visages.enregistrer(signatures).subscribe({
      next: (e) => {
        this.visageEtat.set(e);
        this.enregistrementVisage.set(false);
        this.toast.success(t('Face ID est activé : vous pouvez vous connecter en regardant la caméra'));
        // Laisse voir la coche verte un instant
        setTimeout(() => this.cameraOuverte.set(false), 1200);
      },
      error: () => {
        this.enregistrementVisage.set(false);
        this.cameraOuverte.set(false);
      },
    });
  }

  async supprimerVisage(): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Désactiver Face ID'),
      message: t('Votre visage enregistré sera supprimé. Vous vous connecterez avec votre mot de passe.'),
      libelleConfirmer: t('Désactiver'),
      danger: true,
    });
    if (!ok) return;
    this.visages.supprimer().subscribe(() => {
      this.visageEtat.set({ configure: false, prises: 0, date: null });
      this.toast.success(t('Face ID désactivé'));
    });
  }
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

  /** Bouton appareil photo : menu (changer / retirer) s'il y a déjà une photo, sinon choix du fichier. */
  boutonPhoto(event: MouseEvent, champ: HTMLInputElement): void {
    event.stopPropagation();
    if (this.auth.utilisateur()?.photoVersion) this.menuPhoto.update((o) => !o);
    else champ.click();
  }

  choisirPhoto(champ: HTMLInputElement): void {
    const f = champ.files?.[0];
    champ.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      this.toast.error(t('Choisissez une image (PNG, JPEG, GIF ou WebP)'));
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      this.toast.error(t('Image trop lourde : 15 Mo maximum'));
      return;
    }
    this.fichierPhoto.set(f);
  }

  envoyerPhoto(image: Blob): void {
    this.envoiPhoto.set(true);
    this.photos.changer(image).subscribe({
      next: () => {
        this.envoiPhoto.set(false);
        this.fichierPhoto.set(null);
        this.toast.success(t('Photo de profil mise à jour'));
      },
      error: () => this.envoiPhoto.set(false),
    });
  }

  retirerPhoto(): void {
    this.menuPhoto.set(false);
    this.photos.supprimer().subscribe(() => this.toast.success(t('Photo de profil retirée')));
  }



}
