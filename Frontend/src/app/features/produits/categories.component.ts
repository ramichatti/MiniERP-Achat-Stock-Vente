import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Categorie, SousCategorie } from '../../core/models';
import { CategorieService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { ModalComponent } from '../../shared/modal.component';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

/** Ligne sélectionnée : une catégorie ou une de ses sous-catégories. */
type Selection = { type: 'categorie'; c: Categorie } | { type: 'sous'; s: SousCategorie };

/** Catégories d'articles et leurs sous-catégories (liste hiérarchique façon Business Central). */
@Component({
  selector: 'dc-categories',
  imports: [TPipe, ReactiveFormsModule, ModalComponent, RouterLink, DatePipe],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Stock' | t }}</div>
        <div class="bc-title">
          <h1>{{ 'Catégories d’articles' | t }}</h1>
          <span class="bc-count">{{ '{n} catégories' | t: { n: categories().length } }} · {{ '{n} sous-catégories' | t: { n: nbSous() } }}</span>
        </div>
      </div>

      <div class="cmdbar">
        <div class="cmd-groupe">
          @if (auth.estAdmin()) {
            <button class="cmd" (click)="ouvrirCategorie()"><i class="bi bi-plus-lg"></i> {{ 'Nouvelle catégorie' | t }}</button>
            <button class="cmd" [disabled]="!categories().length" (click)="ouvrirSous()"><i class="bi bi-diagram-3"></i> {{ 'Nouvelle sous-catégorie' | t }}</button>
            <button class="cmd" [disabled]="!selection()" (click)="modifier()"><i class="bi bi-pencil"></i> {{ 'Modifier' | t }}</button>
            <button class="cmd danger" [disabled]="!selection()" (click)="supprimer()"><i class="bi bi-trash"></i> {{ 'Supprimer' | t }}</button>
            <span class="cmd-sep"></span>
          }
          <button class="cmd" [disabled]="!selection()" (click)="articles()"><i class="bi bi-box-seam"></i> {{ 'Articles' | t }}</button>
          <button class="cmd" (click)="toutDeplier(!toutOuvert())"><i class="bi" [class.bi-arrows-collapse]="toutOuvert()" [class.bi-arrows-expand]="!toutOuvert()"></i> {{ (toutOuvert() ? 'Tout réduire' : 'Tout développer') | t }}</button>
          <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
        </div>
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-main padded">
        <div class="table-wrap">
          <table class="table" style="min-width: 620px">
            <thead>
              <tr>
                <th style="width: 130px">{{ 'Code' | t }}</th>
                <th>{{ 'Description' | t }}</th>
                <th>{{ 'Détails' | t }}</th>
                <th class="num">{{ 'Nombre d’articles' | t }}</th>
                <th class="nowrap">{{ 'Date d’ajout' | t }}</th>
              </tr>
            </thead>
            <tbody>
              @for (c of categories(); track c.id) {
                <tr class="cat" [class.selected]="estSelectionnee('categorie', c.id)" (click)="selection.set({ type: 'categorie', c })" (dblclick)="modifier()">
                  <td class="mono nowrap">
                    <button class="chev" [class.invisible]="!c.sousCategories.length" (click)="basculer(c.id); $event.stopPropagation()" [attr.aria-label]="'Sous-catégories' | t">
                      <i class="bi" [class.bi-chevron-down]="estOuverte(c.id)" [class.bi-chevron-right]="!estOuverte(c.id)"></i>
                    </button>
                    CAT-{{ c.id }}
                  </td>
                  <td>
                    <span class="link fw-600" (click)="auth.estAdmin() && ouvrirCategorie(c)">{{ c.nom }}</span>
                    @if (c.sousCategories.length) { <span class="nb-sous">{{ c.sousCategories.length }}</span> }
                  </td>
                  <td class="text-muted">{{ c.description ?? '' }}</td>
                  <td class="num">
                    <a routerLink="/produits" [queryParams]="{ categorie: c.id }" (click)="$event.stopPropagation()">{{ c.nombreProduits }}</a>
                  </td>
                  <td class="text-muted nowrap" [title]="c.createdAt | date: 'dd/MM/yyyy HH:mm'">{{ c.createdAt | date: 'dd/MM/yyyy' }}</td>
                </tr>
                @if (estOuverte(c.id)) {
                  @for (s of c.sousCategories; track s.id) {
                    <tr class="sous" [class.selected]="estSelectionnee('sous', s.id)" (click)="selection.set({ type: 'sous', s })" (dblclick)="modifier()">
                      <td class="mono nowrap text-muted"><span class="retrait"></span>SCAT-{{ s.id }}</td>
                      <td><span class="retrait"></span><span class="link" (click)="auth.estAdmin() && ouvrirSous(s)">{{ s.nom }}</span></td>
                      <td class="text-muted">{{ s.description ?? '' }}</td>
                      <td class="num">{{ s.nombreProduits }}</td>
                      <td class="text-muted nowrap" [title]="s.createdAt | date: 'dd/MM/yyyy HH:mm'">{{ s.createdAt | date: 'dd/MM/yyyy' }}</td>
                    </tr>
                  }
                }
              } @empty {
                @if (!chargement()) { <tr><td colspan="5"><div class="empty"><i class="bi bi-tags"></i>{{ 'Aucune catégorie' | t }}</div></td></tr> }
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <dc-modal [ouvert]="modalOuvert()" [titre]="titreModal()" (fermer)="modalOuvert.set(false)">
      <form [formGroup]="form" (ngSubmit)="enregistrer()" id="form-categorie">
        <div class="bc-fields col-1">
          @if (mode() === 'sous') {
            <div class="bc-field">
              <span class="lbl" style="flex-basis: 30%; max-width: 30%">{{ 'Catégorie' | t }} <span class="req">*</span></span>
              <div class="val">
                <select class="input" formControlName="categorieId">
                  @for (c of categories(); track c.id) { <option [ngValue]="c.id">{{ c.nom }}</option> }
                </select>
              </div>
            </div>
          }
          <div class="bc-field">
            <span class="lbl" style="flex-basis: 30%; max-width: 30%">{{ 'Description' | t }} <span class="req">*</span></span>
            <div class="val">
              <input class="input" formControlName="nom" maxlength="80" [placeholder]="(mode() === 'sous' ? 'ex : Plats décoratifs' : 'ex : Poterie & Céramique') | t" />
              @if (form.controls.nom.touched && form.controls.nom.invalid) { <div class="field-error">{{ 'Obligatoire' | t }}</div> }
            </div>
          </div>
          <div class="bc-field top">
            <span class="lbl" style="flex-basis: 30%; max-width: 30%">{{ 'Détails' | t }}</span>
            <div class="val"><textarea class="input" formControlName="description" rows="3" maxlength="255"></textarea></div>
          </div>
        </div>
      </form>
      <div modal-footer>
        <button class="btn btn-primary" type="submit" form="form-categorie">{{ 'OK' | t }}</button>
        <button class="btn" type="button" (click)="modalOuvert.set(false)">{{ 'Annuler' | t }}</button>
      </div>
    </dc-modal>
  `,
  styles: `
    .chev { border: none; background: none; padding: 0 4px 0 0; color: var(--bc-muted); cursor: pointer; font-size: 12px; }
    .chev.invisible { visibility: hidden; }
    .sous td { background: var(--bc-bg-2); }
    .retrait { display: inline-block; width: 22px; border-inline-start: 1px solid var(--bc-border); height: 14px; margin-inline-end: 6px; vertical-align: middle; }
    .nb-sous { margin-inline-start: 6px; padding: 0 7px; border-radius: 9px; background: var(--bc-accent-light); color: var(--bc-accent); font-size: 11.5px; font-weight: 600; }
  `,
})
export class CategoriesComponent {
  private readonly service = inject(CategorieService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly categories = signal<Categorie[]>([]);
  readonly selection = signal<Selection | null>(null);
  readonly chargement = signal(false);
  readonly modalOuvert = signal(false);
  /** Formulaire : catégorie ou sous-catégorie ; edition = id modifié (null : création). */
  readonly mode = signal<'categorie' | 'sous'>('categorie');
  readonly edition = signal<number | null>(null);
  /** Catégories repliées (toutes dépliées par défaut). */
  private readonly repliees = signal<ReadonlySet<number>>(new Set());

  readonly nbSous = computed(() => this.categories().reduce((n, c) => n + c.sousCategories.length, 0));
  readonly toutOuvert = computed(() => this.repliees().size === 0);
  readonly titreModal = computed(() =>
    this.mode() === 'sous'
      ? this.edition() ? 'Modifier la sous-catégorie' : 'Nouvelle sous-catégorie'
      : this.edition() ? 'Modifier la catégorie' : 'Nouvelle catégorie',
  );

  readonly form = inject(FormBuilder).nonNullable.group({
    categorieId: [null as number | null],
    nom: ['', [Validators.required, Validators.maxLength(80)]],
    description: [''],
  });

  constructor() {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.service.lister().subscribe({
      next: (l) => {
        this.categories.set(l);
        this.selection.set(this.retrouver(l));
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  /** Garde la même ligne sélectionnée après rechargement (sinon la première catégorie). */
  private retrouver(l: Categorie[]): Selection | null {
    const sel = this.selection();
    if (sel?.type === 'sous') {
      const s = l.flatMap((c) => c.sousCategories).find((x) => x.id === sel.s.id);
      if (s) return { type: 'sous', s };
    }
    const c = l.find((x) => sel?.type === 'categorie' && x.id === sel.c.id) ?? l[0];
    return c ? { type: 'categorie', c } : null;
  }

  estSelectionnee(type: Selection['type'], id: number): boolean {
    const s = this.selection();
    return !!s && s.type === type && (s.type === 'categorie' ? s.c.id : s.s.id) === id;
  }

  estOuverte(id: number): boolean {
    return !this.repliees().has(id);
  }

  basculer(id: number): void {
    const r = new Set(this.repliees());
    if (r.has(id)) r.delete(id);
    else r.add(id);
    this.repliees.set(r);
  }

  toutDeplier(ouvrir: boolean): void {
    this.repliees.set(ouvrir ? new Set() : new Set(this.categories().map((c) => c.id)));
  }

  articles(): void {
    const s = this.selection();
    if (!s) return;
    const id = s.type === 'categorie' ? s.c.id : s.s.categorieId;
    this.router.navigate(['/produits'], { queryParams: { categorie: id } });
  }

  ouvrirCategorie(c: Categorie | null = null): void {
    this.mode.set('categorie');
    this.edition.set(c?.id ?? null);
    this.form.reset({ categorieId: null, nom: c?.nom ?? '', description: c?.description ?? '' });
    this.modalOuvert.set(true);
  }

  /** Nouvelle sous-catégorie : proposée dans la catégorie sélectionnée. */
  ouvrirSous(s: SousCategorie | null = null): void {
    const sel = this.selection();
    const parent = s?.categorieId ?? (sel?.type === 'categorie' ? sel.c.id : sel?.s.categorieId) ?? this.categories()[0]?.id ?? null;
    this.mode.set('sous');
    this.edition.set(s?.id ?? null);
    this.form.reset({ categorieId: parent, nom: s?.nom ?? '', description: s?.description ?? '' });
    this.modalOuvert.set(true);
  }

  modifier(): void {
    const s = this.selection();
    if (!s || !this.auth.estAdmin()) return;
    if (s.type === 'categorie') this.ouvrirCategorie(s.c);
    else this.ouvrirSous(s.s);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const id = this.edition();
    const base = { nom: v.nom.trim(), description: v.description.trim() || null };
    if (this.mode() === 'sous') {
      const requete = { ...base, categorieId: v.categorieId! };
      (id ? this.service.modifierSous(id, requete) : this.service.creerSous(requete)).subscribe((res) => {
        this.toast.success(id ? t('Sous-catégorie mise à jour') : t('Sous-catégorie créée'));
        this.modalOuvert.set(false);
        // la catégorie parente est dépliée pour montrer la nouvelle ligne
        const r = new Set(this.repliees());
        r.delete(res.categorieId);
        this.repliees.set(r);
        this.selection.set({ type: 'sous', s: res });
        this.charger();
      });
    } else {
      (id ? this.service.modifier(id, base) : this.service.creer(base)).subscribe((res) => {
        this.toast.success(id ? t('Catégorie mise à jour') : t('Catégorie créée'));
        this.modalOuvert.set(false);
        this.selection.set({ type: 'categorie', c: res });
        this.charger();
      });
    }
  }

  async supprimer(): Promise<void> {
    const sel = this.selection();
    if (!sel) return;
    const sous = sel.type === 'sous';
    const nom = sous ? sel.s.nom : sel.c.nom;
    const ok = await this.confirm.confirmer({
      titre: t(sous ? 'Supprimer la sous-catégorie' : 'Supprimer la catégorie'),
      message: sous
        ? t('Voulez-vous supprimer la sous-catégorie « {nom} » ?', { nom })
        : t('Voulez-vous supprimer la catégorie « {nom} » ?', { nom }),
      libelleConfirmer: t('Oui'),
      danger: true,
    });
    if (!ok) return;
    (sous ? this.service.supprimerSous(sel.s.id) : this.service.supprimer(sel.c.id)).subscribe(() => {
      this.toast.success(t(sous ? 'Sous-catégorie supprimée' : 'Catégorie supprimée'));
      this.selection.set(null);
      this.charger();
    });
  }
}
