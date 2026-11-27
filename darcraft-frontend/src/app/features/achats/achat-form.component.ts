import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Categorie, CommandeAchatRequest, Fournisseur, Produit } from '../../core/models';
import { TAUX_TVA } from '../../core/referentiels';
import { AchatService, CategorieService, FournisseurService, ProduitService } from '../../core/services/api.services';
import { ToastService } from '../../core/services/toast.service';
import { arrondi3, aujourdhuiIso, calculerLigne } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { ItemLookupComponent } from '../../shared/item-lookup.component';
import { ProduitFactboxComponent } from '../../shared/produit-factbox.component';
import { ArticleChoisi, SelectArticlesComponent } from '../../shared/select-articles.component';
import { TndPipe } from '../../shared/tnd.pipe';

interface LigneEdition {
  cle: number;
  produit: Produit | null;
  quantite: number;
  prixUnitaireHT: number;
  tauxTva: number;
}

/** Document « Commande achat » (création / modification d'un brouillon). */
@Component({
  selector: 'dc-achat-form',
  imports: [RouterLink, TndPipe, FasttabComponent, FactboxComponent, ItemLookupComponent, ProduitFactboxComponent, SelectArticlesComponent],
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
  readonly tauxTva = TAUX_TVA;
  readonly Math = Math;

  /** Paramètre de route (modification) et ?fournisseur=ID (présélection). */
  readonly id = input<string>();
  readonly fournisseur = input<string>();

  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly produits = signal<Produit[]>([]);
  readonly categories = signal<Categorie[]>([]);
  readonly numero = signal<string | null>(null);
  readonly enregistrement = signal(false);
  readonly soumis = signal(false);
  readonly selectOuvert = signal(false);

  readonly fournisseurId = signal<number | null>(null);
  readonly dateCommande = signal(aujourdhuiIso());
  readonly dateLivraisonPrevue = signal<string>(aujourdhuiIso(7));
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
    this.lignes().map((l) => (l.produit ? calculerLigne(l.prixUnitaireHT, l.quantite, 0, l.tauxTva) : null)),
  );

  readonly totaux = computed(() => {
    const c = this.calculs().filter((x) => !!x);
    const ht = arrondi3(c.reduce((s, x) => s + x!.ht, 0));
    const tva = arrondi3(c.reduce((s, x) => s + x!.tva, 0));
    return { ht, tva, ttc: arrondi3(ht + tva) };
  });

  readonly quantiteTotale = computed(() => this.lignesValides().reduce((s, l) => s + l.quantite, 0));

  ngOnInit(): void {
    this.fournisseurService.lister(true).subscribe((l) => this.fournisseurs.set(l));
    this.categorieService.lister().subscribe((l) => this.categories.set(l));
    this.produitService.selection().subscribe((l) => this.produits.set(l));
    const id = Number(this.id());
    if (id) {
      this.service.trouver(id).subscribe((c) => {
        if (c.statut !== 'BROUILLON') {
          this.toast.warning('Seule une commande en brouillon peut être modifiée');
          this.router.navigate(['/achats', c.id]);
          return;
        }
        this.numero.set(c.numero);
        this.fournisseurId.set(c.fournisseurId);
        this.dateCommande.set(c.dateCommande);
        this.dateLivraisonPrevue.set(c.dateLivraisonPrevue ?? '');
        this.notes.set(c.notes ?? '');
        this.produitService.selection().subscribe((catalogue) => {
          this.lignes.set(
            c.lignes.map((l) => ({
              cle: ++this.compteur,
              produit: catalogue.find((p) => p.id === l.produitId) ?? null,
              quantite: l.quantite,
              prixUnitaireHT: l.prixUnitaireHT,
              tauxTva: l.tauxTva,
            })),
          );
          this.ajouterLigne();
        });
      });
    } else {
      const f = Number(this.fournisseur());
      if (f) this.fournisseurId.set(f);
      this.ajouterLigne();
    }
  }

  ajouterLigne(activer = true): void {
    const cle = ++this.compteur;
    this.lignes.update((l) => [...l, { cle, produit: null, quantite: 1, prixUnitaireHT: 0, tauxTva: 19 }]);
    if (activer) this.ligneActive.set(cle);
  }

  supprimerLigne(cle: number | null): void {
    if (cle === null) return;
    this.lignes.update((l) => l.filter((x) => x.cle !== cle));
    this.ligneActive.set(this.lignes()[0]?.cle ?? null);
  }

  choisirProduit(cle: number, p: Produit): void {
    this.majLigne(cle, { produit: p, prixUnitaireHT: p.prixAchatHT, tauxTva: p.tauxTva });
    this.ligneActive.set(cle);
    if (!this.fournisseurId() && p.fournisseurId) this.fournisseurId.set(p.fournisseurId);
    if (this.lignes().at(-1)?.cle === cle) this.ajouterLigne(false);
  }

  majLigne(cle: number, modif: Partial<LigneEdition>): void {
    this.lignes.update((l) => l.map((x) => (x.cle === cle ? { ...x, ...modif } : x)));
  }

  ajouterArticles(choix: ArticleChoisi[]): void {
    this.selectOuvert.set(false);
    const lignes = this.lignes().filter((l) => l.produit);
    for (const c of choix) {
      lignes.push({ cle: ++this.compteur, produit: c.produit, quantite: c.quantite, prixUnitaireHT: c.produit.prixAchatHT, tauxTva: c.produit.tauxTva });
    }
    this.lignes.set(lignes);
    if (!this.fournisseurId() && choix[0]?.produit.fournisseurId) this.fournisseurId.set(choix[0].produit.fournisseurId);
    this.ajouterLigne();
  }

  enregistrer(): void {
    this.soumis.set(true);
    if (!this.fournisseurId()) {
      this.toast.warning('Le champ « Fournisseur » doit être renseigné');
      return;
    }
    const lignes = this.lignesValides();
    if (!lignes.length) {
      this.toast.warning('La commande doit contenir au moins une ligne');
      return;
    }
    const requete: CommandeAchatRequest = {
      fournisseurId: this.fournisseurId()!,
      dateCommande: this.dateCommande() || null,
      dateLivraisonPrevue: this.dateLivraisonPrevue() || null,
      notes: this.notes().trim() || null,
      lignes: lignes.map((l) => ({
        produitId: l.produit!.id,
        quantite: l.quantite,
        prixUnitaireHT: l.prixUnitaireHT,
        tauxTva: l.tauxTva,
      })),
    };
    const id = Number(this.id());
    this.enregistrement.set(true);
    (id ? this.service.modifier(id, requete) : this.service.creer(requete)).subscribe({
      next: (c) => {
        this.toast.success(id ? `Commande ${c.numero} mise à jour` : `Commande ${c.numero} enregistrée (brouillon)`);
        this.router.navigate(['/achats', c.id]);
      },
      error: () => this.enregistrement.set(false),
    });
  }
}
