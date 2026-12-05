import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ParametresService } from '../../core/services/api.services';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { LogoComponent } from '../../shared/logo.component';
import { LOCALE, t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { DEVISE_PAR_DEFAUT, DEVISES, Devise, trouverDevise } from '../../core/devise';
import { CONTRASTE_MINIMUM, COULEURS, COULEUR_PAR_DEFAUT, contrasteAvecBlanc, normaliserCouleur, palette } from '../../core/couleur';

const TYPES_ACCEPTES = ['image/png', 'image/jpeg', 'image/gif'];
const TAILLE_MAX = 5 * 1024 * 1024;
const MATRICULE = /^$|^[0-9]{7}[A-Za-z]?(\/[A-Za-z0-9]{1,3}){0,4}$/;
const TELEPHONE = /^$|^[+0-9 ()-]{8,20}$/;
const COULEUR = /^#[0-9a-fA-F]{6}$/;

/** Couleur trop claire : le texte blanc des boutons ne serait pas lisible. */
function couleurLisible(c: AbstractControl<string>): ValidationErrors | null {
  return COULEUR.test(c.value) && contrasteAvecBlanc(c.value) < CONTRASTE_MINIMUM ? { illisible: true } : null;
}

/**
 * Administration > Paramètres de l'application : identité (logo, nom, description), couleur principale,
 * coordonnées imprimées sur les factures et devise, avec un aperçu en direct (bandeau, boutons,
 * onglet, barre, en-tête de facture) dans la couleur choisie.
 */
@Component({
  selector: 'dc-parametres-application',
  imports: [TPipe, ReactiveFormsModule, LogoComponent],
  templateUrl: './application.component.html',
  styleUrl: './application.component.scss',
})
export class ApplicationComponent {
  readonly app = inject(ApplicationService);
  readonly auth = inject(AuthService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly champFichier = viewChild.required<ElementRef<HTMLInputElement>>('fichier');

  readonly enregistrement = signal(false);
  readonly envoi = signal(false);
  /** Image glissée au-dessus de la zone du logo. */
  readonly survol = signal(false);
  readonly devises = DEVISES;
  readonly deviseParDefaut = DEVISE_PAR_DEFAUT;
  readonly couleurs = COULEURS;
  readonly couleurParDefaut = COULEUR_PAR_DEFAUT;

  readonly form = inject(FormBuilder).nonNullable.group({
    nom: [this.app.config().nom, [Validators.required, Validators.maxLength(60)]],
    slogan: [this.app.config().slogan ?? '', Validators.maxLength(150)],
    matriculeFiscal: ['', Validators.pattern(MATRICULE)],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    telephone: ['', Validators.pattern(TELEPHONE)],
    devise: [this.app.config().devise || DEVISE_PAR_DEFAUT],
    couleur: [this.app.couleur(), [Validators.pattern(COULEUR), couleurLisible]],
  });

  /** Valeurs du formulaire en signal : aperçu en direct. */
  readonly valeurs = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  /** Dernières valeurs enregistrées (chargées ou sauvegardées) : base du bouton « Annuler ». */
  private readonly enregistrees = signal(this.form.getRawValue());
  /** Vrai dès qu'une valeur diffère de la version enregistrée. */
  readonly modifie = computed(() => {
    const a = this.enregistrees();
    const v = this.valeurs();
    return (Object.keys(a) as (keyof typeof a)[]).some((k) => (v[k] ?? '') !== a[k]);
  });

  /** Devise sélectionnée (aperçu en direct). */
  readonly deviseChoisie = computed(() => trouverDevise(this.valeurs().devise));

  /** Couleur sélectionnée (#rrggbb). */
  readonly couleurChoisie = computed(() => normaliserCouleur(this.valeurs().couleur));
  /** Couleur choisie avec le sélecteur (hors couleurs proposées). */
  readonly personnalisee = computed(() => !COULEURS.some((c) => c.code === this.couleurChoisie()));
  /** Variables CSS de la couleur choisie, posées sur la colonne d'aperçu seulement (la page garde la couleur enregistrée). */
  readonly styleApercu = computed(() => palette(this.couleurChoisie()));

  constructor() {
    // Coordonnées actuelles (lecture réservée aux utilisateurs connectés)
    this.parametresService.invalider();
    this.parametresService.parametres().subscribe((p) => {
      this.form.patchValue({
        matriculeFiscal: p.societe.matriculeFiscal ?? '',
        email: p.societe.email ?? '',
        telephone: p.societe.telephone ?? '',
      });
      this.enregistrees.set(this.form.getRawValue());
    });
  }

  /** Exemple de montant dans une devise : « 1 234,500 DT ». */
  exemple(d: Devise): string {
    const n = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: d.decimales, maximumFractionDigits: d.decimales });
    return `${n.format(1234.5)} ${d.symbole}`;
  }

  /**
   * Couleur du sélecteur (ou couleur par défaut). Passe par le contrôle du formulaire pour que
   * les pastilles proposées se décochent : un même contrôle lié à deux types de champs ne se
   * resynchronise pas tout seul quand l'un d'eux change.
   */
  choisirCouleur(code: string): void {
    const c = this.form.controls.couleur;
    c.setValue(code.toLowerCase());
    c.markAsDirty();
  }

  /** Revient aux valeurs enregistrées. */
  annuler(): void {
    this.form.reset(this.enregistrees());
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning(t('Corrigez les champs en rouge avant d’enregistrer'));
      return;
    }
    const v = this.form.getRawValue();
    const propre = {
      ...v,
      nom: v.nom.trim(),
      slogan: v.slogan.trim(),
      matriculeFiscal: v.matriculeFiscal.trim().toUpperCase(),
      email: v.email.trim(),
      telephone: v.telephone.trim(),
      devise: v.devise || DEVISE_PAR_DEFAUT,
      couleur: normaliserCouleur(v.couleur),
    };
    const deviseChangee = propre.devise !== this.app.config().devise;
    this.enregistrement.set(true);
    this.app
      .modifier({
        nom: propre.nom,
        slogan: propre.slogan || null,
        matriculeFiscal: propre.matriculeFiscal || null,
        email: propre.email || null,
        telephone: propre.telephone || null,
        devise: propre.devise,
        couleur: propre.couleur,
      })
      .subscribe({
        next: () => {
          // Les factures imprimées relisent les nouvelles coordonnées
          // La nouvelle couleur est déjà appliquée à toute l'interface (ApplicationService)
          this.parametresService.invalider();
          this.form.reset(propre);
          this.enregistrees.set(propre);
          this.toast.success(t('Paramètres de l’application enregistrés'));
          this.enregistrement.set(false);
          // Nouvelle devise : rechargement pour l'appliquer à tous les montants (comme le changement de langue)
          if (deviseChangee) setTimeout(() => location.reload(), 800);
        },
        error: () => this.enregistrement.set(false),
      });
  }

  choisirFichier(): void {
    if (!this.envoi()) this.champFichier().nativeElement.click();
  }

  envoyer(event: Event): void {
    const champ = event.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = '';
    if (fichier) this.televerser(fichier);
  }

  /** Image déposée sur la zone du logo. */
  deposer(event: DragEvent): void {
    event.preventDefault();
    this.survol.set(false);
    const fichier = event.dataTransfer?.files?.[0];
    if (fichier && !this.envoi()) this.televerser(fichier);
  }

  private televerser(fichier: File): void {
    if (!TYPES_ACCEPTES.includes(fichier.type)) {
      this.toast.warning(t('Format non pris en charge : choisissez une image PNG, JPEG ou GIF'));
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      this.toast.warning(t('Fichier trop volumineux (5 Mo maximum)'));
      return;
    }
    this.envoi.set(true);
    this.app.envoyerLogo(fichier).subscribe({
      next: () => {
        this.toast.success(t('Nouveau logo enregistré'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }

  async retablirLogo(): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Logo par défaut'),
      message: t('Voulez-vous supprimer le logo personnalisé et revenir au logo par défaut ?'),
      libelleConfirmer: t('Oui'),
    });
    if (!ok) return;
    this.envoi.set(true);
    this.app.supprimerLogo().subscribe({
      next: () => {
        this.toast.success(t('Logo par défaut rétabli'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }
}
