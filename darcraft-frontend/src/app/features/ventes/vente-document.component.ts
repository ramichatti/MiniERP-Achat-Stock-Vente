import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, ModePaiement, Produit, VenteRequest } from '../../core/models';
import { libelleModePaiement, MODES_PAIEMENT } from '../../core/referentiels';
import { CategorieService, ParametresService, ProduitService, VenteService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3, calculerLigneVente } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ItemLookupComponent } from '../../shared/item-lookup.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { ArticleChoisi, SelectArticlesComponent } from '../../shared/select-articles.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

interface LigneEdition {
  cle: number;
  produit: Produit | null;
  quantite: number;
  /** Réduction en dinars sur le total de la ligne. */
  reduction: number;
}

/**
 * Nouvelle vente au comptoir : validée dès l'enregistrement (stock déduit immédiatement).
 * Prix TTC : montant total = somme des montants de ligne.
 */
@Component({
  selector: 'dc-vente-document',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, FasttabComponent, FactboxComponent, ItemLookupComponent, ProduitFactboxComponent, SelectArticlesComponent],
  templateUrl: './vente-document.component.html',
  styleUrl: './document.scss',
})
export class VenteDocumentComponent implements OnInit {
  private readonly produitService = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
  private readonly venteService = inject(VenteService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly modes = MODES_PAIEMENT;
  readonly aujourdhui = new Date();
  readonly Math = Math;

  readonly produits = signal<Produit[]>([]);
  readonly categories = signal<Categorie[]>([]);
  /** Droit de timbre éventuel (0 par défaut). */
  readonly timbre = signal(0);

  readonly lignes = signal<LigneEdition[]>([]);
  readonly ligneActive = signal<number | null>(null);
  readonly modePaiement = signal<ModePaiement>('ESPECES');
  readonly notes = signal('');
  readonly selectOuvert = signal(false);
  readonly enregistrement = signal(false);
  private compteur = 0;

  readonly lignesValides = computed(() => this.lignes().filter((l) => l.produit));

  readonly calculs = computed(() =>
    this.lignes().map((l) => (l.produit ? calculerLigneVente(l.produit.prixVenteTTC, l.quantite, l.reduction) : null)),
  );

  readonly totaux = computed(() => {
    const c = this.calculs().filter((x) => !!x);
    const reduction = arrondi3(c.reduce((s, x) => s + x!.remise, 0));
    const lignes = arrondi3(c.reduce((s, x) => s + x!.montant, 0));
    const timbre = c.length ? this.timbre() : 0;
    return { reduction, timbre, total: arrondi3(lignes + timbre) };
  });

  readonly articles = computed(() => this.lignesValides().reduce((s, l) => s + l.quantite, 0));
  readonly produitActif = computed(() => this.lignes().find((l) => l.cle === this.ligneActive())?.produit ?? null);
  readonly ruptures = computed(() => this.lignesValides().filter((l) => l.quantite > l.produit!.quantiteStock));
  readonly libelleMode = computed(() => libelleModePaiement(this.modePaiement()));

  ngOnInit(): void {
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.parametresService.parametres().subscribe((p) => this.timbre.set(Number(p.timbreFiscal) || 0));
    this.produitService.selection().subscribe((catalogue) => this.produits.set(catalogue));
    this.ajouterLigne();
  }

  ajouterLigne(activer = true): void {
    const cle = ++this.compteur;
    this.lignes.update((l) => [...l, { cle, produit: null, quantite: 1, reduction: 0 }]);
    if (activer) this.ligneActive.set(cle);
  }

  supprimerLigne(cle: number | null): void {
    if (cle === null) return;
    this.lignes.update((l) => l.filter((x) => x.cle !== cle));
    if (!this.lignes().length) this.ajouterLigne();
    this.ligneActive.set(this.lignes()[0]?.cle ?? null);
  }

  choisirProduit(cle: number, p: Produit): void {
    const existante = this.lignes().find((l) => l.produit?.id === p.id && l.cle !== cle);
    if (existante) {
      this.majLigne(existante.cle, { quantite: existante.quantite + 1 });
      this.supprimerLigne(cle);
      this.ligneActive.set(existante.cle);
      this.toast.info(t('« {article} » est déjà dans la vente : quantité augmentée', { article: p.designation }));
      return;
    }
    this.majLigne(cle, { produit: p, reduction: 0 });
    this.ligneActive.set(cle);
    if (this.lignes().at(-1)?.cle === cle) this.ajouterLigne(false);
  }

  majLigne(cle: number, modif: Partial<LigneEdition>): void {
    this.lignes.update((l) => l.map((x) => (x.cle === cle ? { ...x, ...modif } : x)));
  }

  /** Montant maximal de la réduction : prix unitaire x quantité. */
  maxReduction(l: LigneEdition): number {
    return arrondi3((l.produit?.prixVenteTTC ?? 0) * l.quantite);
  }

  /** Réduction globale de la ligne, bornée entre 0 et le montant de la ligne. */
  majReduction(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { reduction: Math.min(Math.max(valeur || 0, 0), this.maxReduction(l)) });
  }

  /** Changement de quantité : la réduction reste inférieure au nouveau montant de la ligne. */
  majQuantite(l: LigneEdition, valeur: number): void {
    const quantite = Math.max(1, Math.floor(valeur) || 1);
    const max = arrondi3((l.produit?.prixVenteTTC ?? 0) * quantite);
    this.majLigne(l.cle, { quantite, reduction: Math.min(l.reduction, max) });
  }

  ajouterArticles(choix: ArticleChoisi[]): void {
    this.selectOuvert.set(false);
    let lignes = this.lignes().filter((l) => l.produit);
    for (const c of choix) {
      const existante = lignes.find((l) => l.produit!.id === c.produit.id);
      if (existante) {
        lignes = lignes.map((l) => (l === existante ? { ...l, quantite: l.quantite + c.quantite } : l));
      } else {
        lignes = [...lignes, { cle: ++this.compteur, produit: c.produit, quantite: c.quantite, reduction: 0 }];
      }
    }
    this.lignes.set(lignes);
    this.ajouterLigne(false);
    this.ligneActive.set(lignes.at(-1)?.cle ?? null);
    this.toast.success(t('{n} article(s) ajouté(s)', { n: choix.length }));
  }

  enregistrer(): void {
    const lignes = this.lignesValides();
    if (!lignes.length) {
      this.toast.warning(t('Ajoutez au moins un article à la vente'));
      return;
    }
    if (this.ruptures().length) {
      this.toast.warning(t('Stock insuffisant pour « {article} »', { article: this.ruptures()[0]!.produit!.designation }));
      return;
    }
    const requete: VenteRequest = {
      modePaiement: this.modePaiement(),
      notes: this.notes().trim() || null,
      lignes: lignes.map((l) => ({
        produitId: l.produit!.id,
        quantite: l.quantite,
        prixUnitaire: l.produit!.prixVenteTTC,
        reduction: l.reduction,
      })),
    };
    this.enregistrement.set(true);
    this.venteService.creer(requete).subscribe({
      next: (v) => {
        this.toast.success(t('Vente {numero} enregistrée — {montant} DT', { numero: v.numero, montant: v.totalTTC.toFixed(3) }));
        this.router.navigate(['/ventes', v.id]);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
