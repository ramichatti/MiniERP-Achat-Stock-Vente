import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, Page, Produit, StockResume } from '../../core/models';
import { CategorieService, ProduitService, StockService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { debounce } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { FactboxComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';
import { PaginatorComponent } from '../../shared/paginator.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { TndPipe } from '../../shared/tnd.pipe';

@Component({
  selector: 'dc-etat-stock',
  imports: [RouterLink, TndPipe, BadgeComponent, ModalComponent, PaginatorComponent, FactboxComponent, ProduitFactboxComponent],
  templateUrl: './etat-stock.component.html',
})
export class EtatStockComponent {
  private readonly stockService = inject(StockService);
  private readonly produitService = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  /** ?vue=alertes : n'affiche que les articles sous le seuil. */
  readonly vueParam = input<string | undefined>(undefined, { alias: 'vue' });

  readonly resume = signal<StockResume | null>(null);
  readonly resultat = signal<Page<Produit> | null>(null);
  readonly categories = signal<Categorie[]>([]);
  readonly chargement = signal(false);
  readonly selection = signal<Produit | null>(null);

  readonly q = signal('');
  readonly categorieId = signal<number | null>(null);
  readonly enAlerte = signal(false);
  readonly page = signal(0);
  readonly taille = 15;

  // Ajustement d'inventaire
  readonly cible = signal<Produit | null>(null);
  readonly quantiteConstatee = signal<number>(0);
  readonly motif = signal('Inventaire physique');
  readonly ecart = computed(() => this.quantiteConstatee() - (this.cible()?.quantiteStock ?? 0));
  readonly enregistrement = signal(false);

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.chargerProduits();
  });

  constructor() {
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    effect(() => {
      const alertes = this.vueParam() === 'alertes';
      untracked(() => {
        this.enAlerte.set(alertes);
        this.page.set(0);
        this.charger();
      });
    });
  }

  charger(): void {
    this.stockService.resume().subscribe((r) => this.resume.set(r));
    this.chargerProduits();
  }

  chargerProduits(): void {
    this.chargement.set(true);
    this.produitService
      .rechercher({
        q: this.q(),
        categorieId: this.categorieId(),
        actif: true,
        enAlerte: this.enAlerte() || null,
        page: this.page(),
        size: this.taille,
        tri: 'quantiteStock',
        sens: 'asc',
      })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.selection.set(r.content.find((p) => p.id === this.selection()?.id) ?? r.content[0] ?? null);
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
    this.chargerProduits();
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.chargerProduits();
  }

  ecritures(): void {
    const p = this.selection();
    if (p) this.router.navigate(['/stock/mouvements'], { queryParams: { produit: p.id, ref: p.reference } });
  }

  ouvrirAjustement(p: Produit): void {
    this.cible.set(p);
    this.quantiteConstatee.set(p.quantiteStock);
    this.motif.set('Inventaire physique');
  }

  ajuster(): void {
    const p = this.cible();
    if (!p || this.ecart() === 0 || !this.motif().trim()) return;
    this.enregistrement.set(true);
    this.stockService.ajuster(p.id, this.quantiteConstatee(), this.motif().trim()).subscribe({
      next: (m) => {
        this.toast.success(`Ajustement ${m.referenceDocument} validé : stock ${m.stockAvant} → ${m.stockApres}`);
        this.cible.set(null);
        this.enregistrement.set(false);
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
