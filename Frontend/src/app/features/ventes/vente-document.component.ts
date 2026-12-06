import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal, viewChildren } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, ModePaiement, Produit, VenteRequest } from '../../core/models';
import { libelleModePaiement, MODES_PAIEMENT } from '../../core/referentiels';
import { CategorieService, ParametresService, ProduitService, VenteService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3 } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ItemLookupComponent } from '../../shared/item-lookup.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { ArticleChoisi, SelectArticlesComponent } from '../../shared/select-articles.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { montant } from '../../core/devise';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

interface LigneEdition {
  cle: number;
  produit: Produit | null;
  quantite: number;
  /** Prix unitaire TTC saisi par l'utilisateur (proposé à partir du prix de vente de l'article). */
  prixUnitaire: number;
}

/**
 * Nouvelle vente au comptoir : validée dès l'enregistrement (stock déduit immédiatement).
 * Le prix unitaire (TTC) de chaque ligne est saisi par l'utilisateur, sans réduction :
 * montant de ligne = quantité x prix unitaire ; montant total = somme des montants de ligne.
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

  /** Montant de chaque ligne : quantité x prix unitaire (null pour une ligne vide). */
  readonly montants = computed(() => this.lignes().map((l) => (l.produit ? arrondi3(l.prixUnitaire * l.quantite) : null)));

  readonly totaux = computed(() => {
    const m = this.montants().filter((x): x is number => x !== null);
    const lignes = arrondi3(m.reduce((s, x) => s + x, 0));
    const timbre = m.length ? this.timbre() : 0;
    return { timbre, total: arrondi3(lignes + timbre) };
  });

  readonly articles = computed(() => this.lignesValides().reduce((s, l) => s + l.quantite, 0));
  readonly produitActif = computed(() => this.lignes().find((l) => l.cle === this.ligneActive())?.produit ?? null);
  readonly ruptures = computed(() => this.lignesValides().filter((l) => l.quantite > l.produit!.quantiteStock));
  /** Lignes dont le prix unitaire n'a pas encore été saisi. */
  readonly sansPrix = computed(() => this.lignesValides().filter((l) => l.prixUnitaire <= 0));
  readonly libelleMode = computed(() => libelleModePaiement(this.modePaiement()));

  ngOnInit(): void {
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.parametresService.parametres().subscribe((p) => this.timbre.set(Number(p.timbreFiscal) || 0));
    this.produitService.selection().subscribe((catalogue) => this.produits.set(catalogue));
    this.ajouterLigne();
  }

  ajouterLigne(activer = true): void {
    const cle = ++this.compteur;
    this.lignes.update((l) => [...l, { cle, produit: null, quantite: 1, prixUnitaire: 0 }]);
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
      // Article déjà dans la vente (scanné une 2e fois) : +1 sur sa ligne
      this.majLigne(existante.cle, { quantite: existante.quantite + 1 });
      this.lignes.update((l) => l.filter((x) => x.cle !== cle));
      this.ligneActive.set(existante.cle);
      this.toast.info(t('« {article} » est déjà dans la vente : quantité augmentée', { article: p.designation }));
    } else {
      // Le prix unitaire est saisi par le vendeur (le prix vendeur est affiché comme repère sous la description)
      this.majLigne(cle, { produit: p, prixUnitaire: 0 });
      this.ligneActive.set(cle);
    }
    // Toujours une ligne vide en bas, prête pour le scan suivant, avec le curseur dedans
    if (this.lignes().at(-1)?.produit) this.ajouterLigne(false);
    setTimeout(() => this.lookups().at(-1)?.focus());
  }

  /** Champs « N° » de chaque ligne (le dernier est la ligne vide). */
  private readonly lookups = viewChildren(ItemLookupComponent);

  /** Lignes dont le prix vendeur est affiché (masqué par défaut, comme un mot de passe, pour que le client ne le voie pas). */
  private readonly prixAffiches = signal<ReadonlySet<number>>(new Set());

  prixVisible(cle: number): boolean {
    return this.prixAffiches().has(cle);
  }

  basculerPrix(cle: number): void {
    const s = new Set(this.prixAffiches());
    if (s.has(cle)) s.delete(cle);
    else s.add(cle);
    this.prixAffiches.set(s);
  }

  majLigne(cle: number, modif: Partial<LigneEdition>): void {
    this.lignes.update((l) => l.map((x) => (x.cle === cle ? { ...x, ...modif } : x)));
  }

  /** Prix unitaire saisi par l'utilisateur (jamais négatif). */
  majPrix(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { prixUnitaire: arrondi3(Math.max(0, valeur || 0)) });
  }

  majQuantite(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { quantite: Math.max(1, Math.floor(valeur) || 1) });
  }

  ajouterArticles(choix: ArticleChoisi[]): void {
    this.selectOuvert.set(false);
    let lignes = this.lignes().filter((l) => l.produit);
    for (const c of choix) {
      const existante = lignes.find((l) => l.produit!.id === c.produit.id);
      if (existante) {
        lignes = lignes.map((l) => (l === existante ? { ...l, quantite: l.quantite + c.quantite } : l));
      } else {
        lignes = [...lignes, { cle: ++this.compteur, produit: c.produit, quantite: c.quantite, prixUnitaire: 0 }];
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
    if (this.sansPrix().length) {
      this.toast.warning(t('Saisissez le prix unitaire de « {article} »', { article: this.sansPrix()[0]!.produit!.designation }));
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
        prixUnitaire: l.prixUnitaire,
      })),
    };
    this.enregistrement.set(true);
    this.venteService.creer(requete).subscribe({
      next: (v) => {
        this.toast.success(t('Vente {numero} enregistrée — {montant}', { numero: v.numero, montant: montant(v.totalTTC) }));
        this.router.navigate(['/ventes', v.id]);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
