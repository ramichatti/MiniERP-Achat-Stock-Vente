import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, CommandeAchatRequest, Fournisseur, Produit } from '../../core/models';
import { AchatService, CategorieService, FournisseurService, ProduitService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3, aujourdhuiIso, calculerLigneVente } from '../../core/utils';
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
  /** Prix unitaire d'achat (proposé : coût actuel de l'article). */
  prixUnitaire: number;
  /** Réduction en dinars sur le total de la ligne. */
  reduction: number;
}

/**
 * Nouvel achat (facture fournisseur) : même principe que la vente.
 * Pas de statut ni de TVA : l'achat est réceptionné dès l'enregistrement (entrée en stock + CMUP).
 */
@Component({
  selector: 'dc-achat-form',
  imports: [TPipe, RouterLink, TndPipe, FasttabComponent, FactboxComponent, ItemLookupComponent, ProduitFactboxComponent, SelectArticlesComponent],
  templateUrl: './achat-form.component.html',
  styleUrl: '../ventes/document.scss',
})
export class AchatFormComponent implements OnInit {
  private readonly service = inject(AchatService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly produitService = inject(ProduitService);
  private readonly categorieService = inject(CategorieService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly aujourdhui = aujourdhuiIso();

  /** ?fournisseur=ID : présélection depuis la fiche fournisseur. */
  readonly fournisseur = input<string>();

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly produits = signal<Produit[]>([]);
  readonly categories = signal<Categorie[]>([]);
  readonly enregistrement = signal(false);
  readonly soumis = signal(false);
  readonly selectOuvert = signal(false);

  readonly fournisseurId = signal<number | null>(null);
  readonly dateAchat = signal(aujourdhuiIso());
  readonly notes = signal('');
  readonly lignes = signal<LigneEdition[]>([]);
  readonly ligneActive = signal<number | null>(null);
  private compteur = 0;

  readonly fournisseurChoisi = computed(() => this.fournisseurs().find((f) => f.id === this.fournisseurId()) ?? null);
  readonly lignesValides = computed(() => this.lignes().filter((l) => l.produit));
  readonly produitActif = computed(() => this.lignes().find((l) => l.cle === this.ligneActive())?.produit ?? null);

  /** Articles du fournisseur choisi proposés en premier. */
  readonly produitsTries = computed(() => {
    const fid = this.fournisseurId();
    return [...this.produits()].sort((a, b) => {
      const pa = a.fournisseurId === fid ? 0 : 1;
      const pb = b.fournisseurId === fid ? 0 : 1;
      return pa - pb || a.designation.localeCompare(b.designation);
    });
  });

  readonly calculs = computed(() =>
    this.lignes().map((l) => (l.produit ? calculerLigneVente(l.prixUnitaire, l.quantite, l.reduction) : null)),
  );

  readonly totaux = computed(() => {
    const c = this.calculs().filter((x) => !!x);
    return {
      reduction: arrondi3(c.reduce((s, x) => s + x!.remise, 0)),
      total: arrondi3(c.reduce((s, x) => s + x!.montant, 0)),
    };
  });

  readonly articles = computed(() => this.lignesValides().reduce((s, l) => s + l.quantite, 0));

  ngOnInit(): void {
    this.fournisseurService.lister(true).subscribe((l) => this.fournisseurs.set(l));
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.produitService.selection().subscribe((l) => this.produits.set(l));
    const f = Number(this.fournisseur());
    if (f) this.fournisseurId.set(f);
    this.ajouterLigne();
  }

  ajouterLigne(activer = true): void {
    const cle = ++this.compteur;
    this.lignes.update((l) => [...l, { cle, produit: null, quantite: 1, prixUnitaire: 0, reduction: 0 }]);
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
      this.toast.info(t('« {article} » est déjà dans l’achat : quantité augmentée', { article: p.designation }));
      return;
    }
    this.majLigne(cle, { produit: p, prixUnitaire: p.prixAchatHT, reduction: 0 });
    this.ligneActive.set(cle);
    if (!this.fournisseurId() && p.fournisseurId) this.fournisseurId.set(p.fournisseurId);
    if (this.lignes().at(-1)?.cle === cle) this.ajouterLigne(false);
  }

  majLigne(cle: number, modif: Partial<LigneEdition>): void {
    this.lignes.update((l) => l.map((x) => (x.cle === cle ? { ...x, ...modif } : x)));
  }

  /** Montant maximal de la réduction : prix unitaire x quantité. */
  maxReduction(l: LigneEdition): number {
    return arrondi3(l.prixUnitaire * l.quantite);
  }

  majQuantite(l: LigneEdition, valeur: number): void {
    const quantite = Math.max(1, Math.floor(valeur) || 1);
    this.majLigne(l.cle, { quantite, reduction: Math.min(l.reduction, arrondi3(l.prixUnitaire * quantite)) });
  }

  majPrix(l: LigneEdition, valeur: number): void {
    const prixUnitaire = Math.max(0, valeur || 0);
    this.majLigne(l.cle, { prixUnitaire, reduction: Math.min(l.reduction, arrondi3(prixUnitaire * l.quantite)) });
  }

  majReduction(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { reduction: Math.min(Math.max(valeur || 0, 0), this.maxReduction(l)) });
  }

  ajouterArticles(choix: ArticleChoisi[]): void {
    this.selectOuvert.set(false);
    let lignes = this.lignes().filter((l) => l.produit);
    for (const c of choix) {
      const existante = lignes.find((l) => l.produit!.id === c.produit.id);
      if (existante) {
        lignes = lignes.map((l) => (l === existante ? { ...l, quantite: l.quantite + c.quantite } : l));
      } else {
        lignes = [...lignes, { cle: ++this.compteur, produit: c.produit, quantite: c.quantite, prixUnitaire: c.produit.prixAchatHT, reduction: 0 }];
      }
    }
    this.lignes.set(lignes);
    if (!this.fournisseurId() && choix[0]?.produit.fournisseurId) this.fournisseurId.set(choix[0].produit.fournisseurId);
    this.ajouterLigne(false);
    this.ligneActive.set(lignes.at(-1)?.cle ?? null);
    this.toast.success(t('{n} article(s) ajouté(s)', { n: choix.length }));
  }

  enregistrer(): void {
    this.soumis.set(true);
    if (!this.fournisseurId()) {
      this.toast.warning(t('Le champ « Fournisseur » doit être renseigné'));
      return;
    }
    const lignes = this.lignesValides();
    if (!lignes.length) {
      this.toast.warning(t('Ajoutez au moins un article à l’achat'));
      return;
    }
    const requete: CommandeAchatRequest = {
      fournisseurId: this.fournisseurId()!,
      dateAchat: this.dateAchat() || null,
      notes: this.notes().trim() || null,
      lignes: lignes.map((l) => ({
        produitId: l.produit!.id,
        quantite: l.quantite,
        prixUnitaire: l.prixUnitaire,
        reduction: l.reduction,
      })),
    };
    this.enregistrement.set(true);
    this.service.creer(requete).subscribe({
      next: (c) => {
        this.toast.success(t('Achat {numero} enregistré — {n} article(s) entrés en stock', { numero: c.numero, n: c.nombreArticles }));
        this.router.navigate(['/achats', c.id]);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
