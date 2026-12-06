import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, CommandeAchatRequest, Fournisseur, Produit } from '../../core/models';
import { AchatService, CategorieService, FournisseurService, ProduitService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3, aujourdhuiIso } from '../../core/utils';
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
  /** Prix de vente TTC saisi par l'administrateur (proposé : prix de vente actuel ; 0 = non saisi). */
  prixVente: number;
}

/**
 * Nouvel achat (facture fournisseur) : même principe que la vente.
 * Pas de statut, de TVA ni de réduction : montant de ligne = quantité x prix unitaire.
 * L'achat est réceptionné dès l'enregistrement (entrée en stock + CMUP).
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
  /** ?articles=12:5,13:2 : lignes pré-remplies (page « À commander »). */
  readonly articlesParam = input<string | undefined>(undefined, { alias: 'articles' });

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

  /** Articles proposés : seulement ceux du fournisseur choisi (tous tant qu'aucun fournisseur n'est choisi). */
  readonly produitsTries = computed(() => {
    const fid = this.fournisseurId();
    return this.produits()
      .filter((p) => !fid || p.fournisseurId === fid)
      .sort((a, b) => a.designation.localeCompare(b.designation));
  });

  /** Montant de chaque ligne : quantité x prix unitaire (null pour une ligne vide). */
  readonly montants = computed(() => this.lignes().map((l) => (l.produit ? arrondi3(l.prixUnitaire * l.quantite) : null)));

  readonly totaux = computed(() => ({
    total: arrondi3(this.montants().reduce<number>((s, x) => s + (x ?? 0), 0)),
  }));

  readonly articles = computed(() => this.lignesValides().reduce((s, l) => s + l.quantite, 0));

  ngOnInit(): void {
    this.fournisseurService.lister(true).subscribe((l) => this.fournisseurs.set(l));
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    const f = Number(this.fournisseur());
    if (f) this.fournisseurId.set(f);
    this.produitService.selection().subscribe((l) => {
      this.produits.set(l);
      this.preRemplir(l);
    });
    this.ajouterLigne();
  }

  /** Lignes demandées par ?articles=id:qte,… (prix d'achat proposé : coût actuel ; prix vendeur actuel). */
  private preRemplir(catalogue: Produit[]): void {
    const demande = this.articlesParam();
    if (!demande) return;
    const lignes: LigneEdition[] = [];
    for (const morceau of demande.split(',')) {
      const [id, qte] = morceau.split(':').map(Number);
      const p = catalogue.find((x) => x.id === id);
      if (p && qte > 0) {
        lignes.push({ cle: ++this.compteur, produit: p, quantite: Math.floor(qte), prixUnitaire: p.prixAchatHT, prixVente: p.prixVenteTTC });
      }
    }
    if (!lignes.length) return;
    this.lignes.set(lignes);
    this.ajouterLigne(false);
    this.ligneActive.set(lignes[0].cle);
  }

  ajouterLigne(activer = true): void {
    const cle = ++this.compteur;
    this.lignes.update((l) => [...l, { cle, produit: null, quantite: 1, prixUnitaire: 0, prixVente: 0 }]);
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
    this.majLigne(cle, { produit: p, prixUnitaire: p.prixAchatHT, prixVente: p.prixVenteTTC });
    this.ligneActive.set(cle);
    if (!this.fournisseurId() && p.fournisseurId) this.fournisseurId.set(p.fournisseurId);
    if (this.lignes().at(-1)?.cle === cle) this.ajouterLigne(false);
  }

  majLigne(cle: number, modif: Partial<LigneEdition>): void {
    this.lignes.update((l) => l.map((x) => (x.cle === cle ? { ...x, ...modif } : x)));
  }

  majQuantite(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { quantite: Math.max(1, Math.floor(valeur) || 1) });
  }

  /** Prix de vente TTC saisi par l'administrateur. */
  majPrixVente(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { prixVente: arrondi3(Math.max(0, valeur || 0)) });
  }

  majPrix(l: LigneEdition, valeur: number): void {
    this.majLigne(l.cle, { prixUnitaire: arrondi3(Math.max(0, valeur || 0)) });
  }

  ajouterArticles(choix: ArticleChoisi[]): void {
    this.selectOuvert.set(false);
    let lignes = this.lignes().filter((l) => l.produit);
    for (const c of choix) {
      const existante = lignes.find((l) => l.produit!.id === c.produit.id);
      if (existante) {
        lignes = lignes.map((l) => (l === existante ? { ...l, quantite: l.quantite + c.quantite } : l));
      } else {
        lignes = [...lignes, { cle: ++this.compteur, produit: c.produit, quantite: c.quantite, prixUnitaire: c.produit.prixAchatHT, prixVente: c.produit.prixVenteTTC }];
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
        prixVente: l.prixVente > 0 ? l.prixVente : null,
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
