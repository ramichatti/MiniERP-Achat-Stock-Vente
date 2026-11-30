import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Categorie, Fournisseur, Page, Produit, ProduitRequest } from '../../core/models';
import { TAUX_TVA, UNITES } from '../../core/referentiels';
import { CategorieService, FournisseurService, ProduitService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3, debounce } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { FasttabComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';
import { PaginatorComponent } from '../../shared/paginator.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

type Vue = 'actifs' | 'alertes' | 'inactifs';

@Component({
  selector: 'dc-produits',
  imports: [TPipe, 
    ReactiveFormsModule, ModalComponent, PaginatorComponent, BadgeComponent, TndPipe, DecimalPipe, RouterLink,
    FasttabComponent, ProduitFactboxComponent,
  ],
  templateUrl: './produits.component.html',
})
export class ProduitsComponent {
  private readonly service = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly tauxTva = TAUX_TVA;
  readonly unites = UNITES;

  /** Paramètres d'URL : ?q=REF, ?categorie=ID, ?nouveau=1 */
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });
  readonly categorie = input<string>();
  readonly nouveau = input<string>();

  readonly resultat = signal<Page<Produit> | null>(null);
  readonly chargement = signal(false);
  readonly categories = signal<Categorie[]>([]);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly selection = signal<Produit | null>(null);

  readonly q = signal('');
  readonly vue = signal<Vue>('actifs');
  readonly categorieId = signal<number | null>(null);
  readonly page = signal(0);
  readonly tri = signal('designation');
  readonly sens = signal<'asc' | 'desc'>('asc');
  readonly taille = 15;

  readonly modalOuvert = signal(false);
  readonly edition = signal<Produit | null>(null);
  readonly enregistrement = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    reference: [''],
    designation: ['', [Validators.required, Validators.maxLength(150)]],
    categorieId: [null as number | null, Validators.required],
    fournisseurId: [null as number | null],
    origine: [''],
    matiere: [''],
    unite: ['Pièce'],
    prixAchatHT: [0, [Validators.required, Validators.min(0)]],
    prixVenteHT: [0, [Validators.required, Validators.min(0)]],
    tauxTva: [19, Validators.required],
    stockMinimum: [0, [Validators.min(0)]],
    description: [''],
    actif: [true],
  });

  private readonly valeurs = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  readonly apercu = computed(() => {
    const v = this.valeurs();
    const achat = Number(v.prixAchatHT) || 0;
    const vente = Number(v.prixVenteHT) || 0;
    const taux = Number(v.tauxTva) || 0;
    const ttc = arrondi3(vente + (vente * taux) / 100);
    const marge = arrondi3(vente - achat);
    return { ttc, marge, tauxMarge: achat > 0 ? (marge / achat) * 100 : 0 };
  });

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  constructor() {
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.fournisseurService.lister(true).subscribe((l) => this.fournisseurs.set(l));
    // Réagit aux paramètres d'URL (liens du Role Center, de la recherche, des catégories…)
    effect(() => {
      const q = this.qParam() ?? '';
      const cat = Number(this.categorie()) || null;
      const nouveau = this.nouveau();
      untracked(() => {
        this.q.set(q);
        this.categorieId.set(cat);
        this.page.set(0);
        this.charger();
        if (nouveau && this.auth.estAdmin()) this.ouvrir();
      });
    });
  }

  charger(): void {
    this.chargement.set(true);
    const vue = this.vue();
    this.service
      .rechercher({
        q: this.q(),
        categorieId: this.categorieId(),
        actif: vue !== 'inactifs',
        enAlerte: vue === 'alertes' || null,
        page: this.page(),
        size: this.taille,
        tri: this.tri(),
        sens: this.sens(),
      })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          const sel = this.selection();
          this.selection.set(r.content.find((p) => p.id === sel?.id) ?? r.content[0] ?? null);
          this.chargement.set(false);
        },
        error: () => this.chargement.set(false),
      });
  }

  rechercher(valeur: string): void {
    this.q.set(valeur);
    this.rechercheDifferee();
  }

  changerVue(v: Vue): void {
    this.vue.set(v);
    this.page.set(0);
    this.charger();
  }

  changerCategorie(id: number | null): void {
    this.categorieId.set(id);
    this.page.set(0);
    this.charger();
  }

  trier(champ: string): void {
    if (this.tri() === champ) this.sens.set(this.sens() === 'asc' ? 'desc' : 'asc');
    else {
      this.tri.set(champ);
      this.sens.set('asc');
    }
    this.charger();
  }

  iconeTri(champ: string): string {
    if (this.tri() !== champ) return 'bi bi-arrow-down-up op';
    return this.sens() === 'asc' ? 'bi bi-arrow-up' : 'bi bi-arrow-down';
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.charger();
  }

  ecritures(): void {
    const p = this.selection();
    if (p) this.router.navigate(['/stock/mouvements'], { queryParams: { produit: p.id, ref: p.reference } });
  }

  ouvrir(p: Produit | null = null): void {
    this.edition.set(p);
    this.form.reset({
      reference: p?.reference ?? '',
      designation: p?.designation ?? '',
      categorieId: p?.categorieId ?? this.categorieId(),
      fournisseurId: p?.fournisseurId ?? null,
      origine: p?.origine ?? '',
      matiere: p?.matiere ?? '',
      unite: p?.unite ?? 'Pièce',
      prixAchatHT: p?.prixAchatHT ?? 0,
      prixVenteHT: p?.prixVenteHT ?? 0,
      tauxTva: p?.tauxTva ?? 19,
      stockMinimum: p?.stockMinimum ?? 2,
      description: p?.description ?? '',
      actif: p?.actif ?? true,
    });
    this.modalOuvert.set(true);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete: ProduitRequest = {
      ...v,
      reference: v.reference || null,
      origine: v.origine || null,
      matiere: v.matiere || null,
      description: v.description || null,
      prixAchatHT: Number(v.prixAchatHT),
      prixVenteHT: Number(v.prixVenteHT),
      tauxTva: Number(v.tauxTva),
      stockMinimum: Number(v.stockMinimum) || 0,
    };
    const p = this.edition();
    this.enregistrement.set(true);
    (p ? this.service.modifier(p.id, requete) : this.service.creer(requete)).subscribe({
      next: (res) => {
        this.toast.success(t(p ? 'Article {ref} mis à jour' : 'Article {ref} créé', { ref: res.reference }));
        this.modalOuvert.set(false);
        this.enregistrement.set(false);
        this.selection.set(res);
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }

  basculer(p: Produit): void {
    this.service.basculerActif(p.id).subscribe((res) => {
      this.toast.success(res.actif ? t('Article réactivé') : t('Article désactivé (retiré de la vente)'));
      this.charger();
    });
  }

  async supprimer(p: Produit): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Supprimer l’article'),
      message: t('Voulez-vous supprimer l’article {ref} « {nom} » ? Un article ayant des écritures de stock ne peut qu’être désactivé.', { ref: p.reference, nom: p.designation }),
      libelleConfirmer: t('Oui'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(p.id).subscribe(() => {
      this.toast.success(t('Article supprimé'));
      this.selection.set(null);
      this.charger();
    });
  }
}
