import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Categorie } from '../../core/models';
import { CategorieService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { ModalComponent } from '../../shared/modal.component';

@Component({
  selector: 'dc-categories',
  imports: [ReactiveFormsModule, ModalComponent, RouterLink],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">Stock</div>
        <div class="bc-title">
          <h1>Catégories d’articles</h1>
          <span class="bc-count">{{ categories().length }} catégories</span>
        </div>
      </div>

      <div class="cmdbar">
        @if (auth.estAdmin()) {
          <button class="cmd" (click)="ouvrir()"><i class="bi bi-plus-lg"></i> Nouveau</button>
          <button class="cmd" [disabled]="!selection()" (click)="ouvrir(selection())"><i class="bi bi-pencil"></i> Modifier</button>
          <button class="cmd danger" [disabled]="!selection()" (click)="supprimer(selection()!)"><i class="bi bi-trash"></i> Supprimer</button>
          <span class="cmd-sep"></span>
        }
        <button class="cmd" [disabled]="!selection()" (click)="articles()"><i class="bi bi-box-seam"></i> Articles</button>
        <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> Actualiser</button>
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-main padded">
        <div class="table-wrap">
          <table class="table" style="min-width: 560px">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Détails</th>
                <th class="num">Nombre d’articles</th>
              </tr>
            </thead>
            <tbody>
              @for (c of categories(); track c.id) {
                <tr [class.selected]="selection()?.id === c.id" (click)="selection.set(c)" (dblclick)="auth.estAdmin() && ouvrir(c)">
                  <td class="mono">CAT-{{ c.id }}</td>
                  <td><span class="link" (click)="auth.estAdmin() && ouvrir(c)">{{ c.nom }}</span></td>
                  <td class="text-muted">{{ c.description ?? '' }}</td>
                  <td class="num">
                    <a routerLink="/produits" [queryParams]="{ categorie: c.id }" (click)="$event.stopPropagation()">{{ c.nombreProduits }}</a>
                  </td>
                </tr>
              } @empty {
                @if (!chargement()) { <tr><td colspan="4"><div class="empty"><i class="bi bi-tags"></i>Aucune catégorie</div></td></tr> }
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <dc-modal [ouvert]="modalOuvert()" [titre]="edition() ? 'Modifier la catégorie' : 'Nouvelle catégorie'" (fermer)="modalOuvert.set(false)">
      <form [formGroup]="form" (ngSubmit)="enregistrer()" id="form-categorie">
        <div class="bc-fields col-1">
          <div class="bc-field">
            <span class="lbl" style="flex-basis: 30%; max-width: 30%">Description <span class="req">*</span></span>
            <div class="val">
              <input class="input" formControlName="nom" placeholder="ex : Poterie & Céramique" />
              @if (form.controls.nom.touched && form.controls.nom.invalid) { <div class="field-error">Obligatoire</div> }
            </div>
          </div>
          <div class="bc-field top">
            <span class="lbl" style="flex-basis: 30%; max-width: 30%">Détails</span>
            <div class="val"><textarea class="input" formControlName="description" rows="3"></textarea></div>
          </div>
        </div>
      </form>
      <div modal-footer>
        <button class="btn btn-primary" type="submit" form="form-categorie">OK</button>
        <button class="btn" type="button" (click)="modalOuvert.set(false)">Annuler</button>
      </div>
    </dc-modal>
  `,
})
export class CategoriesComponent {
  private readonly service = inject(CategorieService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly categories = signal<Categorie[]>([]);
  readonly selection = signal<Categorie | null>(null);
  readonly chargement = signal(false);
  readonly modalOuvert = signal(false);
  readonly edition = signal<Categorie | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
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
        this.selection.set(l.find((c) => c.id === this.selection()?.id) ?? l[0] ?? null);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  articles(): void {
    const c = this.selection();
    if (c) this.router.navigate(['/produits'], { queryParams: { categorie: c.id } });
  }

  ouvrir(c: Categorie | null = null): void {
    this.edition.set(c);
    this.form.reset({ nom: c?.nom ?? '', description: c?.description ?? '' });
    this.modalOuvert.set(true);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete = { nom: v.nom, description: v.description || null };
    const c = this.edition();
    (c ? this.service.modifier(c.id, requete) : this.service.creer(requete)).subscribe(() => {
      this.toast.success(c ? 'Catégorie mise à jour' : 'Catégorie créée');
      this.modalOuvert.set(false);
      this.charger();
    });
  }

  async supprimer(c: Categorie): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: 'Supprimer la catégorie',
      message: `Voulez-vous supprimer la catégorie « ${c.nom} » ?`,
      libelleConfirmer: 'Oui',
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(c.id).subscribe(() => {
      this.toast.success('Catégorie supprimée');
      this.selection.set(null);
      this.charger();
    });
  }
}
