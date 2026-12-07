import { DatePipe } from '@angular/common';
import { ApplicationService } from '../../core/services/application.service';
import { VisageService } from '../../core/services/visage.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Role, Utilisateur, UtilisateurRequest } from '../../core/models';
import { UtilisateurService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { initiales } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

@Component({
  selector: 'dc-utilisateurs',
  imports: [TPipe, ReactiveFormsModule, ModalComponent, DatePipe, FactboxComponent, FasttabComponent, AvatarComponent],
  templateUrl: './utilisateurs.component.html',
})
export class UtilisateursComponent {
  private readonly service = inject(UtilisateurService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  readonly auth = inject(AuthService);
  readonly initiales = initiales;

  readonly utilisateurs = signal<Utilisateur[]>([]);
  readonly chargement = signal(false);
  readonly recherche = signal('');
  readonly selection = signal<Utilisateur | null>(null);

  readonly modalOuvert = signal(false);
  readonly edition = signal<Utilisateur | null>(null);
  readonly enregistrement = signal(false);

  readonly mdpCible = signal<Utilisateur | null>(null);
  readonly nouveauMdp = signal('');

  readonly filtres = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    return this.utilisateurs().filter(
      (u) => !q || [u.nomComplet, u.username, u.email].some((v) => v.toLowerCase().includes(q)),
    );
  });

  readonly stats = computed(() => {
    const l = this.utilisateurs();
    return {
      total: l.length,
      admins: l.filter((u) => u.role === 'ADMIN').length,
      employes: l.filter((u) => u.role === 'EMPLOYE').length,
      inactifs: l.filter((u) => !u.actif).length,
    };
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    prenom: ['', Validators.required],
    nom: ['', Validators.required],
    username: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9._-]+$/)]],
    email: ['', [Validators.required, Validators.email]],
    telephone: [''],
    role: ['EMPLOYE' as Role, Validators.required],
    password: ['', Validators.minLength(6)],
    actif: [true],
  });

  private readonly modulesFaceId = inject(ApplicationService);
  private readonly visagesVerifies = inject(VisageService);

  constructor() {
    // Sceau « Face ID vérifié » sur les photos (module Face ID actif)
    if (this.modulesFaceId.moduleActif('FACEID')) this.visagesVerifies.chargerVerifies();
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.service.lister().subscribe({
      next: (l) => {
        this.utilisateurs.set(l);
        this.selection.set(l.find((u) => u.id === this.selection()?.id) ?? l[0] ?? null);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  estMoi(u: Utilisateur): boolean {
    return u.id === this.auth.utilisateur()?.id;
  }

  ouvrir(u: Utilisateur | null = null): void {
    this.edition.set(u);
    this.form.reset({
      prenom: u?.prenom ?? '',
      nom: u?.nom ?? '',
      username: u?.username ?? '',
      email: u?.email ?? '',
      telephone: u?.telephone ?? '',
      role: u?.role ?? 'EMPLOYE',
      password: '',
      actif: u?.actif ?? true,
    });
    const pwd = this.form.controls.password;
    pwd.setValidators(u ? [Validators.minLength(6)] : [Validators.required, Validators.minLength(6)]);
    pwd.updateValueAndValidity();
    this.modalOuvert.set(true);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete: UtilisateurRequest = { ...v, telephone: v.telephone || null, password: v.password || null };
    const u = this.edition();
    this.enregistrement.set(true);
    (u ? this.service.modifier(u.id, requete) : this.service.creer(requete)).subscribe({
      next: () => {
        this.toast.success(u ? t('Utilisateur mis à jour') : t('Utilisateur créé'));
        this.modalOuvert.set(false);
        this.enregistrement.set(false);
        if (u && this.estMoi(u)) this.auth.rafraichirProfil();
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }

  basculer(u: Utilisateur): void {
    this.service.basculerActif(u.id).subscribe((res) => {
      this.toast.success(t(res.actif ? 'Compte de {nom} réactivé' : 'Compte de {nom} désactivé', { nom: res.nomComplet }));
      this.charger();
    });
  }

  ouvrirMdp(u: Utilisateur): void {
    this.nouveauMdp.set('');
    this.mdpCible.set(u);
  }

  reinitialiserMdp(): void {
    const u = this.mdpCible();
    if (!u || this.nouveauMdp().length < 6) return;
    this.service.reinitialiserMotDePasse(u.id, this.nouveauMdp()).subscribe(() => {
      this.toast.success(t('Mot de passe de {nom} réinitialisé', { nom: u.nomComplet }));
      this.mdpCible.set(null);
    });
  }

  async supprimer(u: Utilisateur): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Supprimer l’utilisateur'),
      message: t('Supprimer le compte de {nom} ({login}) ? S’il a déjà enregistré des opérations, désactivez-le plutôt.', { nom: u.nomComplet, login: u.username }),
      libelleConfirmer: t('Supprimer'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(u.id).subscribe(() => {
      this.toast.success(t('Utilisateur supprimé'));
      this.charger();
    });
  }
}
