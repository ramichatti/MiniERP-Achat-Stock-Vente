import { DatePipe } from '@angular/common';
import { ApplicationService } from '../../core/services/application.service';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Categorie, Fournisseur, Page, Produit, ProduitRequest } from '../../core/models';
import { CategorieService, FournisseurService, ProduitService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { debounce } from '../../core/utils';
import { ModalComponent } from '../../shared/modal.component';
import { PaginatorComponent } from '../../shared/paginator.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

type Vue = 'actifs' | 'inactifs';

@Component({
  selector: 'dc-produits',
  imports: [TPipe, ReactiveFormsModule, ModalComponent, PaginatorComponent, TndPipe, DatePipe, RouterLink, ProduitFactboxComponent],
  templateUrl: './produits.component.html',
  styles: `
    .sku { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .desc-courte { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* Nom lisible sur une ou deux lignes (et non un mot par ligne) */
    .nom { min-width: 170px; }
    .infos-article { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--bc-border-2); }
    .infos-titre { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--bc-muted); margin-bottom: 4px; }
  `,
})
export class ProduitsComponent {
  private readonly service = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly appModules = inject(ApplicationService);

  /** Paramètres d'URL : ?q=REF, ?categorie=ID, ?nouveau=1 */
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });
  readonly categorie = input<string>();
  readonly nouveau = input<string>();

  readonly resultat = signal<Page<Produit> | null>(null);
  readonly chargement = signal(false);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly categories = signal<Categorie[]>([]);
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

  /**
   * Fiche article (ajout et modification) : nom, catégorie, description, couleur, design.
   * Le n° est automatique ; fournisseur, coût et stock viennent des achats et des ventes.
   */
  readonly form = inject(FormBuilder).nonNullable.group({
    designation: ['', [Validators.required, Validators.maxLength(150)]],
    categorieId: [null as number | null, Validators.required],
    sousCategorieId: [null as number | null],
    fournisseurId: [null as number | null],
    description: ['', Validators.maxLength(1000)],
    couleur: ['', Validators.maxLength(50)],
    design: ['', Validators.maxLength(80)],
    seuilQuantite: [0, [Validators.required, Validators.min(0)]],
    codeBarres: ['', Validators.pattern(/^$|^[0-9]{13}$/)],
  });

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  constructor() {
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.form.controls.categorieId.valueChanges.subscribe((id) => {
      const sous = this.form.controls.sousCategorieId;
      if (sous.value !== null && !this.sousCategoriesDe(id).some((x) => x.id === sous.value)) sous.setValue(null);
    });
    // Fournisseurs : module Achats
    if (this.appModules.moduleActif('ACHATS')) this.fournisseurService.lister(true).subscribe((l) => this.fournisseurs.set(l));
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
    if (p) this.router.navigate(['/stock/mouvements'], { queryParams: { produit: p.id, ref: p.sku } });
  }

  /** Sous-catégories de la catégorie choisie dans la fiche. */
  sousCategoriesDe(categorieId: number | null) {
    return this.categories().find((c) => c.id === categorieId)?.sousCategories ?? [];
  }

  ouvrir(p: Produit | null = null): void {
    this.edition.set(p);
    this.form.reset({
      designation: p?.designation ?? '',
      categorieId: p?.categorieId ?? this.categorieId(),
      sousCategorieId: p?.sousCategorieId ?? null,
      fournisseurId: p?.fournisseurId ?? null,
      description: p?.description ?? '',
      couleur: p?.couleur ?? '',
      design: p?.design ?? '',
      seuilQuantite: p?.seuilQuantite ?? 0,
      codeBarres: p?.codeBarres ?? '',
    });
    this.modalOuvert.set(true);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const p = this.edition();
    const requete: ProduitRequest = {
      // Le n° est attribué automatiquement à la création (PRD-00001…) et ne change pas ensuite.
      reference: null,
      designation: v.designation.trim(),
      categorieId: v.categorieId,
      sousCategorieId: v.sousCategorieId,
      fournisseurId: v.fournisseurId,
      description: v.description.trim() || null,
      couleur: v.couleur.trim() || null,
      design: v.design.trim() || null,
      seuilQuantite: Math.max(0, Math.floor(Number(v.seuilQuantite) || 0)),
      codeBarres: v.codeBarres.trim() || null,
    };
    this.enregistrement.set(true);
    (p ? this.service.modifier(p.id, requete) : this.service.creer(requete)).subscribe({
      next: (res) => {
        this.toast.success(t(p ? 'Article {ref} mis à jour' : 'Article {ref} créé', { ref: res.sku }));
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
      message: t('Voulez-vous supprimer l’article {ref} « {nom} » ? Un article ayant des écritures de stock ne peut qu’être désactivé.', { ref: p.sku, nom: p.designation }),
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
