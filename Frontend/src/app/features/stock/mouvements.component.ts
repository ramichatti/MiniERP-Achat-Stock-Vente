import { DatePipe } from '@angular/common';
import { AvatarComponent } from '../../shared/avatar.component';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MouvementStock, Page, TypeMouvement } from '../../core/models';
import { TYPES_MOUVEMENT } from '../../core/referentiels';
import { StockService } from '../../core/services/api.services';
import { ApplicationService } from '../../core/services/application.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { debounce } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { CasseDialogComponent } from '../../shared/casse-dialog.component';
import { PaginatorComponent } from '../../shared/paginator.component';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

@Component({
  selector: 'dc-mouvements',
  imports: [TPipe, DatePipe, RouterLink, BadgeComponent, PaginatorComponent, CasseDialogComponent, AvatarComponent],
  templateUrl: './mouvements.component.html',
})
export class MouvementsComponent implements OnInit {
  private readonly service = inject(StockService);
  readonly app = inject(ApplicationService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  /** Écriture sélectionnée (« Annuler la casse »). */
  readonly selection = signal<MouvementStock | null>(null);
  /** Déclaration de casse. */
  readonly casseOuverte = signal(false);

  /** Paramètres d'URL optionnels : ?produit=ID&ref=REF (depuis l'état du stock). */
  readonly produit = input<string>();
  readonly ref = input<string>();
  /** ?type=SORTIE_CASSE (depuis le tableau de bord) : ouvre le journal filtré sur ce type. */
  readonly typeUrl = input<string | undefined>(undefined, { alias: 'type' });

  readonly types = Object.entries(TYPES_MOUVEMENT).map(([valeur, e]) => ({ valeur: valeur as TypeMouvement, label: e.label }));
  readonly resultat = signal<Page<MouvementStock> | null>(null);
  readonly chargement = signal(false);

  readonly q = signal('');
  readonly produitId = signal<number | null>(null);
  readonly produitRef = signal<string | null>(null);
  readonly type = signal<TypeMouvement | null>(null);
  readonly du = signal<string | null>(null);
  readonly au = signal<string | null>(null);
  readonly page = signal(0);
  readonly taille = 15;

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  ngOnInit(): void {
    const id = Number(this.produit());
    if (id) {
      this.produitId.set(id);
      this.produitRef.set(this.ref() ?? `#${id}`);
    }
    const type = this.typeUrl();
    if (type && type in TYPES_MOUVEMENT) this.type.set(type as TypeMouvement);
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.service
      .mouvements({
        q: this.q(),
        produitId: this.produitId(),
        type: this.type(),
        du: this.du(),
        au: this.au(),
        page: this.page(),
        size: this.taille,
      })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.selection.set(r.content.find((m) => m.id === this.selection()?.id) ?? null);
          this.chargement.set(false);
        },
        error: () => this.chargement.set(false),
      });
  }

  rechercher(v: string): void {
    this.q.set(v);
    this.rechercheDifferee();
  }

  filtrer(action: () => void): void {
    action();
    this.page.set(0);
    this.charger();
  }

  retirerProduit(): void {
    this.filtrer(() => {
      this.produitId.set(null);
      this.produitRef.set(null);
    });
  }

  reinitialiser(): void {
    this.filtrer(() => {
      this.q.set('');
      this.type.set(null);
      this.du.set(null);
      this.au.set(null);
      this.produitId.set(null);
      this.produitRef.set(null);
    });
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.charger();
  }

  /** Casse déclarée par erreur : l'écriture est retirée et l'article revient en stock. */
  async annulerCasse(): Promise<void> {
    const m = this.selection();
    if (!m || m.type !== 'SORTIE_CASSE') return;
    const ok = await this.confirm.confirmer({
      titre: t('Annuler la casse {ref} ?', { ref: m.referenceDocument ?? '' }),
      message: t('L’écriture « Sortie casse » est retirée du journal et {n} × {article} revient en stock.', {
        n: m.quantite,
        article: m.produitDesignation,
      }),
      libelleConfirmer: t('Oui, annuler la casse'),
      danger: true,
    });
    if (!ok) return;
    this.service.annulerCasse(m.id).subscribe(() => {
      this.toast.success(t('Casse {ref} annulée : l’article revient en stock', { ref: m.referenceDocument ?? '' }));
      this.selection.set(null);
      this.charger();
    });
  }

  /** Libellé de l'écriture (enregistré en français) traduit dans la langue de l'application. */
  motif(m: MouvementStock): string {
    const texte = m.motif;
    if (!texte) return '';
    // Motif d'une casse : saisi par l'utilisateur, affiché tel quel
    if (m.type === 'SORTIE_CASSE') return texte;
    const achat = /^Achat (\S+) - (.+)$/.exec(texte);
    if (achat) return t('Achat {ref} - {fournisseur}', { ref: achat[1], fournisseur: achat[2] });
    const vente = /^Vente (\S+)$/.exec(texte);
    if (vente) return t('Vente {ref}', { ref: vente[1] });
    return t(texte.replace("'", '’'));
  }
}
