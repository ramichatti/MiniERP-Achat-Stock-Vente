import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Fournisseur, FournisseurRequest } from '../../core/models';
import { GOUVERNORATS } from '../../core/referentiels';
import { FournisseurService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

const MATRICULE = /^$|^[0-9]{7}[A-Za-z]?(\/[A-Za-z0-9]{1,3}){0,4}$/;
const TELEPHONE = /^$|^[+0-9 ()-]{8,20}$/;

@Component({
  selector: 'dc-fournisseurs',
  imports: [TPipe, ReactiveFormsModule, ModalComponent, RouterLink, FactboxComponent, FasttabComponent, DatePipe],
  templateUrl: './fournisseurs.component.html',
})
export class FournisseursComponent {
  private readonly service = inject(FournisseurService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  readonly auth = inject(AuthService);
  readonly gouvernorats = GOUVERNORATS;

  /** ?nouveau=1 : ouvre directement la fiche de création. */
  readonly nouveau = input<string>();
  /** ?q=… : recherche pré-remplie (lien depuis un article). */
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly chargement = signal(false);
  readonly recherche = signal('');
  readonly filtreStatut = signal<'tous' | 'actifs' | 'inactifs'>('actifs');
  readonly selection = signal<Fournisseur | null>(null);

  readonly modalOuvert = signal(false);
  readonly edition = signal<Fournisseur | null>(null);
  readonly enregistrement = signal(false);

  readonly filtres = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    const statut = this.filtreStatut();
    return this.fournisseurs().filter((f) => {
      if (statut === 'actifs' && !f.actif) return false;
      if (statut === 'inactifs' && f.actif) return false;
      if (!q) return true;
      return [f.raisonSociale, f.code, f.ville, f.specialite, f.matriculeFiscal, f.contact]
        .some((v) => v?.toLowerCase().includes(q));
    });
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    raisonSociale: ['', [Validators.required, Validators.maxLength(150)]],
    matriculeFiscal: ['', Validators.pattern(MATRICULE)],
    specialite: [''],
    contact: [''],
    telephone: ['', Validators.pattern(TELEPHONE)],
    email: ['', Validators.email],
    adresse: [''],
    ville: [''],
    gouvernorat: [''],
    notes: [''],
    actif: [true],
  });

  constructor() {
    this.charger();
    effect(() => {
      if (this.nouveau() && this.auth.estAdmin()) untracked(() => this.ouvrir());
    });
    effect(() => {
      const q = this.qParam();
      if (q) untracked(() => this.recherche.set(q));
    });
  }

  charger(): void {
    this.chargement.set(true);
    this.service.lister().subscribe({
      next: (l) => {
        this.fournisseurs.set(l);
        const sel = this.selection();
        this.selection.set(l.find((f) => f.id === sel?.id) ?? this.filtres()[0] ?? null);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  ouvrir(f: Fournisseur | null = null): void {
    this.edition.set(f);
    this.form.reset({
      raisonSociale: f?.raisonSociale ?? '',
      matriculeFiscal: f?.matriculeFiscal ?? '',
      specialite: f?.specialite ?? '',
      contact: f?.contact ?? '',
      telephone: f?.telephone ?? '',
      email: f?.email ?? '',
      adresse: f?.adresse ?? '',
      ville: f?.ville ?? '',
      gouvernorat: f?.gouvernorat ?? '',
      notes: f?.notes ?? '',
      actif: f?.actif ?? true,
    });
    this.modalOuvert.set(true);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete: FournisseurRequest = {
      ...v,
      matriculeFiscal: v.matriculeFiscal || null,
      specialite: v.specialite || null,
      contact: v.contact || null,
      telephone: v.telephone || null,
      email: v.email || null,
      adresse: v.adresse || null,
      ville: v.ville || null,
      gouvernorat: v.gouvernorat || null,
      notes: v.notes || null,
    };
    const f = this.edition();
    this.enregistrement.set(true);
    (f ? this.service.modifier(f.id, requete) : this.service.creer(requete)).subscribe({
      next: (res) => {
        this.toast.success(f ? t('Fournisseur mis à jour') : t('Fournisseur {code} créé', { code: res.code }));
        this.modalOuvert.set(false);
        this.enregistrement.set(false);
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }

  basculer(f: Fournisseur): void {
    this.service.basculerActif(f.id).subscribe((res) => {
      this.toast.success(res.actif ? t('Fournisseur réactivé') : t('Fournisseur désactivé'));
      this.charger();
    });
  }

  async supprimer(f: Fournisseur): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Supprimer le fournisseur'),
      message: t('Supprimer définitivement « {nom} » ? Cette action est irréversible.', { nom: f.raisonSociale }),
      libelleConfirmer: t('Supprimer'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(f.id).subscribe(() => {
      this.toast.success(t('Fournisseur supprimé'));
      this.charger();
    });
  }
}
