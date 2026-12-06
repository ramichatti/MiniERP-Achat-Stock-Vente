import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { LogoComponent } from '../../shared/logo.component';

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
 * Page d'accueil commune à l'administrateur et à l'employé, sans chiffres :
 * bandeau de bienvenue (rôle, salutation selon l'heure, message) et actions rapides selon le rôle.
 */
@Component({
  selector: 'dc-accueil',
  imports: [TPipe, RouterLink, LogoComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.scss',
})
export class AccueilComponent {
  readonly auth = inject(AuthService);
  readonly app = inject(ApplicationService);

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

  /** Huit raccourcis, selon les droits du rôle. */
  readonly actions = computed<ActionRapide[]>(() => {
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
      ];
    }
    return [
      ...vente,
      factures,
      a('Fournisseurs', 'Ateliers et artisans', 'bi-building', '/fournisseurs', 'achat'),
      a('Catégories', 'Familles d’articles', 'bi-tags', '/categories', 'catalogue'),
      articles,
      ...stock,
    ];
  });
}
