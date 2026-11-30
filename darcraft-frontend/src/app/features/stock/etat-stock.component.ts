import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, Page, Produit, StockResume } from '../../core/models';
import { CategorieService, ProduitService, StockService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { debounce } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { FactboxComponent } from '../../shared/bc.components';
import { PaginatorComponent } from '../../shared/paginator.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { TPipe } from '../../core/i18n/t.pipe';

@Component({
  selector: 'dc-etat-stock',
  imports: [TPipe, RouterLink, TndPipe, BadgeComponent, PaginatorComponent, FactboxComponent, ProduitFactboxComponent],
  templateUrl: './etat-stock.component.html',
})
export class EtatStockComponent {
  private readonly stockService = inject(StockService);
  private readonly produitService = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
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

}
