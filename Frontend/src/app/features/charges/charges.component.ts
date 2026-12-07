import { DatePipe } from '@angular/common';
import { ApplicationService } from '../../core/services/application.service';
import { VisageService } from '../../core/services/visage.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Charge, ChargeRequest, ChargesMois, Salaire, TypeCharge } from '../../core/models';
import { TYPES_CHARGE } from '../../core/referentiels';
import { ChargeService, UtilisateurService } from '../../core/services/api.services';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { LOCALE, t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { deviseCourante, montant } from '../../core/devise';

/** « AAAA-MM » d'une date (heure locale). */
function moisDe(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** « AAAA-MM-JJ » d'une date (heure locale). */
function jourDe(d: Date): string {
  return `${moisDe(d)}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Charges de la boutique, mois par mois (administrateur) :
 * - salaires des employés = (prix de vente − prix vendeur) × taux de commission, calculés à partir des ventes ;
 * - électricité, internet, eau (et autres) saisies par l'administrateur ;
 * - résultat du mois = ventes − achats − salaires − charges.
 */
@Component({
  selector: 'dc-charges',
  imports: [TPipe, TndPipe, DatePipe, ReactiveFormsModule, ModalComponent, FasttabComponent, FactboxComponent, AvatarComponent],
  templateUrl: './charges.component.html',
  styles: `
    .kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; padding: 12px 24px 4px; }
    .kpi { background: var(--bc-surface); border: 1px solid var(--bc-border, #e1dfdd); border-radius: 6px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; }
    .kpi span { font-size: 12px; color: var(--bc-muted); }
    .kpi strong { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .kpi small { font-size: 11px; color: var(--bc-muted); }
    .kpi.resultat { border-inline-start: 4px solid var(--bc-green, #107c10); }
    .kpi.resultat strong { color: var(--bc-green, #107c10); }
    .kpi.resultat.negatif { border-inline-start-color: var(--bc-red, #a4262c); }
    .kpi.resultat.negatif strong { color: var(--bc-red, #a4262c); }
    .mois-nav { display: inline-flex; align-items: center; gap: 4px; }
    .taux { width: 84px; }
    .type-charge { display: inline-flex; align-items: center; gap: 6px; }
    tfoot td { font-weight: 600; border-top: 2px solid var(--bc-border, #e1dfdd); }
    .formule { margin: 0 0 8px; }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `,
})
export class ChargesComponent {
  /** Symbole de la devise de l'application (DT par défaut). */
  readonly symbole = deviseCourante().symbole;
  private readonly service = inject(ChargeService);
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  readonly types = TYPES_CHARGE;
  readonly moisCourant = moisDe(new Date());
  readonly mois = signal(this.moisCourant);
  readonly donnees = signal<ChargesMois | null>(null);
  readonly chargement = signal(false);
  /** Charge sélectionnée (Modifier / Supprimer). */
  readonly selection = signal<Charge | null>(null);

  readonly modalOuvert = signal(false);
  readonly edition = signal<Charge | null>(null);
  readonly enregistrement = signal(false);
  readonly form = this.fb.nonNullable.group({
    type: ['ELECTRICITE' as TypeCharge, Validators.required],
    dateCharge: ['', Validators.required],
    montant: [0, [Validators.required, Validators.min(0.001)]],
    libelle: ['', Validators.maxLength(120)],
  });

  /** « décembre 2026 » / « December 2026 ». */
  readonly libelleMois = computed(() => {
    const [a, m] = this.mois().split('-').map(Number);
    return new Date(a, m - 1, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  });

  /** Total par type de charge saisie (factbox). */
  readonly repartition = computed(() => {
    const d = this.donnees();
    return this.types.map((ty) => ({
      ...ty,
      montant: (d?.charges ?? []).filter((c) => c.type === ty.valeur).reduce((s, c) => s + c.montant, 0),
    }));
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
    this.service.mois(this.mois()).subscribe({
      next: (d) => {
        this.donnees.set(d);
        this.selection.set(d.charges.find((c) => c.id === this.selection()?.id) ?? null);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  /** Mois précédent (−1) ou suivant (+1). */
  decaler(n: number): void {
    const [a, m] = this.mois().split('-').map(Number);
    this.choisirMois(moisDe(new Date(a, m - 1 + n, 1)));
  }

  choisirMois(valeur: string): void {
    if (!/^\d{4}-\d{2}$/.test(valeur)) return;
    this.mois.set(valeur);
    this.selection.set(null);
    this.charger();
  }

  icone(type: TypeCharge): string {
    return this.types.find((ty) => ty.valeur === type)?.icone ?? 'bi-receipt';
  }

  libelleType(type: TypeCharge): string {
    return this.types.find((ty) => ty.valeur === type)?.label ?? type;
  }

  /** Taux de commission saisi dans la grille des salaires (0 à 100 %). */
  changerTaux(s: Salaire, valeur: number): void {
    if (!Number.isFinite(valeur) || valeur < 0 || valeur > 100) {
      this.toast.error(t('Le taux de commission doit être compris entre 0 et 100 %'));
      this.charger();
      return;
    }
    if (valeur === s.tauxCommission) return;
    this.utilisateurService.changerCommission(s.utilisateurId, valeur).subscribe(() => {
      this.toast.success(t('Commission de {nom} : {taux} %', { nom: s.nomComplet, taux: valeur }));
      this.charger();
    });
  }

  /** Nouvelle charge (c = null) ou modification de la charge c. */
  ouvrir(c: Charge | null): void {
    this.edition.set(c);
    // Nouvelle charge : aujourd'hui si le mois affiché est le mois en cours, sinon le dernier jour du mois affiché
    const [a, m] = this.mois().split('-').map(Number);
    const date = this.mois() === this.moisCourant ? jourDe(new Date()) : jourDe(new Date(a, m, 0));
    this.form.reset({
      type: c?.type ?? 'ELECTRICITE',
      dateCharge: c?.dateCharge ?? date,
      montant: c?.montant ?? 0,
      libelle: c?.libelle ?? '',
    });
    this.modalOuvert.set(true);
  }

  /** Le libellé n'est obligatoire que pour une charge « Autre ». */
  enregistrer(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid || (v.type === 'AUTRE' && !v.libelle.trim())) {
      this.form.markAllAsTouched();
      return;
    }
    const requete: ChargeRequest = { type: v.type, dateCharge: v.dateCharge, montant: v.montant, libelle: v.libelle.trim() || null };
    const c = this.edition();
    this.enregistrement.set(true);
    (c ? this.service.modifier(c.id, requete) : this.service.creer(requete)).subscribe({
      next: (res) => {
        this.enregistrement.set(false);
        this.modalOuvert.set(false);
        this.toast.success(c ? t('Charge mise à jour') : t('Charge « {type} » enregistrée', { type: this.libelleType(res.type) }));
        // Affiche le mois de la charge enregistrée
        const moisCharge = res.dateCharge.slice(0, 7);
        if (moisCharge !== this.mois()) this.mois.set(moisCharge);
        this.selection.set(res);
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }

  async supprimer(): Promise<void> {
    const c = this.selection();
    if (!c) return;
    const ok = await this.confirm.confirmer({
      titre: t('Supprimer la charge ?'),
      message: t('{type} du {date} : {montant}', {
        type: this.libelleType(c.type),
        date: c.dateCharge.split('-').reverse().join('/'),
        montant: montant(c.montant),
      }),
      libelleConfirmer: t('Oui, supprimer'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(c.id).subscribe(() => {
      this.toast.success(t('Charge supprimée'));
      this.selection.set(null);
      this.charger();
    });
  }
}
