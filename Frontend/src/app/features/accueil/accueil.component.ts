import { Component, computed, inject, signal } from '@angular/core';
import { AvatarComponent } from '../../shared/avatar.component';
import { RouterLink } from '@angular/router';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { LogoComponent } from '../../shared/logo.component';
import { Produit } from '../../core/models';
import { StockService } from '../../core/services/api.services';

/** Couleur d'un domaine : ventes, achats, catalogue, stock, gestion. */
type Domaine = 'vente' | 'achat' | 'catalogue' | 'stock' | 'gestion';

interface ActionRapide {
  libelle: string;
  description: string;
  icone: string;
  lien: string;
  domaine: Domaine;
}

/**
 * Page d'accueil commune à l'administrateur et à l'employé, sans chiffres financiers :
 * bandeau de bienvenue (rôle, salutation, boutons rapides), actions rapides selon le rôle,
 * articles à surveiller (rupture ou sous le seuil) et astuces.
 */
@Component({
  selector: 'dc-accueil',
  imports: [TPipe, RouterLink, LogoComponent, AvatarComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
})
export class AccueilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);
  private readonly stockService = inject(StockService);

  /** Articles en rupture d'abord, puis sous le seuil. */
  readonly alertes = signal<Produit[]>([]);
  readonly chargement = signal(true);

  constructor() {
    if (!this.app.moduleActif('STOCK')) {
      this.chargement.set(false);
    } else this.stockService.alertes().subscribe({
      next: (l) => {
        this.alertes.set([...l].sort((a, b) => a.quantiteStock - b.quantiteStock));
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  /** Remplissage de la jauge : stock rapporté au seuil (0 à 100 %). */
  remplissage(p: Produit): number {
    return p.seuilQuantite > 0 ? Math.max(0, Math.min(100, (p.quantiteStock / p.seuilQuantite) * 100)) : 0;
  }

  /** Ouvre la recherche de la barre du haut (même raccourci que Alt+Q). */
  rechercher(): void {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', altKey: true }));
  }

  /** Salutation selon le moment de la journée. */
  readonly salutation = (() => {
    const h = new Date().getHours();
    return t(h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir');
  })();

  /** Phrase d'accueil selon le rôle. */
  readonly message = computed(() =>
    this.auth.estAdmin()
      ? t('Ventes, achats, stock et équipe : tout se gère depuis cet espace.')
      : t('Prêt pour une nouvelle vente ? Vos raccourcis sont juste en dessous.'),
  );

  /** Raccourcis selon les droits du rôle, sans ceux des modules désactivés. */
  readonly actions = computed(() => this.toutesActions().filter((x) => this.app.lienActif(x.lien)));

  private readonly toutesActions = computed<ActionRapide[]>(() => {
    const a = (libelle: string, description: string, icone: string, lien: string, domaine: Domaine): ActionRapide => ({
      libelle: t(libelle),
      description: t(description),
      icone,
      lien,
      domaine,
    });
    const vente = [
      a('Nouvelle vente', 'Saisir une vente au comptoir', 'bi-plus-square', '/ventes/nouvelle', 'vente'),
      a('Factures de vente', 'Historique des ventes', 'bi-receipt', '/ventes', 'vente'),
    ];
    const factures = a('Factures d’achat', 'Historique des achats', 'bi-receipt-cutoff', '/achats', 'achat');
    const articles = a('Articles', 'Catalogue produits', 'bi-box-seam', '/produits', 'catalogue');
    const stock = [
      a('État du stock', 'Niveaux et valorisation', 'bi-clipboard-data', '/stock', 'stock'),
      a('À commander', 'Articles au seuil ou en rupture', 'bi-cart-plus', '/a-commander', 'stock'),
    ];
    if (this.auth.estAdmin()) {
      return [
        ...vente,
        a('Nouvel achat', 'Facture fournisseur, entrée en stock', 'bi-bag-plus', '/achats/nouveau', 'achat'),
        factures,
        articles,
        ...stock,
        a('Charges', 'Salaires et charges du mois', 'bi-cash-coin', '/charges', 'gestion'),
        a('Réclamations', 'Traiter les réclamations des employés', 'bi-chat-square-text', '/reclamations', 'gestion'),
      ];
    }
    return [
      ...vente,
      factures,
      a('Fournisseurs', 'Ateliers et artisans', 'bi-building', '/fournisseurs', 'achat'),
      a('Catégories', 'Familles d’articles', 'bi-tags', '/categories', 'catalogue'),
      articles,
      ...stock,
      a('Réclamations', 'Signaler un problème à l’administrateur', 'bi-chat-square-text', '/reclamations', 'gestion'),
    ];
  });
}
