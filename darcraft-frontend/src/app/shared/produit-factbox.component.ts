import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Produit } from '../core/models';
import { BadgeComponent } from './badge.component';
import { FactboxComponent } from './bc.components';
import { TndPipe } from './tnd.pipe';
import { TPipe } from '../core/i18n/t.pipe';
import { AuthService } from '../core/services/auth.service';

/** FactBox « Détails de l'article » réutilisée dans les listes et les documents. */
@Component({
  selector: 'dc-produit-factbox',
  imports: [TPipe, FactboxComponent, TndPipe, DatePipe, BadgeComponent, RouterLink],
  template: `
    <dc-factbox titre="Détails de l'article">
      @if (produit(); as p) {
        <div class="fb-row"><span>{{ 'N°' | t }}</span><span class="mono">{{ p.reference }}</span></div>
        <div class="fb-row"><span>{{ 'SKU' | t }}</span><span class="mono small" style="word-break: break-all">{{ p.sku }}</span></div>
        @if (p.codeBarres) { <div class="fb-row"><span>{{ 'Code-barres' | t }}</span><span class="mono">{{ p.codeBarres }}</span></div> }
        <div class="fb-row"><span>{{ 'Nom' | t }}</span><span class="fw-600">{{ p.designation }}</span></div>
        @if (p.description) { <div class="fb-row"><span>{{ 'Description' | t }}</span><span>{{ p.description }}</span></div> }
        <div class="fb-row"><span>{{ 'Catégorie' | t }}</span><span>{{ p.categorieNom }}</span></div>
        @if (p.sousCategorieNom) { <div class="fb-row"><span>{{ 'Sous-catégorie' | t }}</span><span>{{ p.sousCategorieNom }}</span></div> }
        @if (p.couleur) { <div class="fb-row"><span>{{ 'Couleur' | t }}</span><span>{{ p.couleur }}</span></div> }
        @if (p.design) { <div class="fb-row"><span>{{ 'Design' | t }}</span><span>{{ p.design }}</span></div> }
        @if (p.origine) { <div class="fb-row"><span>{{ 'Origine' | t }}</span><span>{{ p.origine }}</span></div> }
        @if (p.matiere) { <div class="fb-row"><span>{{ 'Matière' | t }}</span><span>{{ p.matiere }}</span></div> }
        <div class="fb-row"><span>{{ 'Fournisseur' | t }}</span><span>{{ p.fournisseurNom ?? '—' }}</span></div>
        <div class="fb-row"><span>{{ 'Date d’ajout' | t }}</span><span>{{ p.createdAt | date: 'dd/MM/yyyy' }}</span></div>
      } @else {
        <div class="fb-empty">{{ 'Sélectionnez un article.' | t }}</div>
      }
    </dc-factbox>

    @if (produit(); as p) {
      <dc-factbox titre="Disponibilité">
        <div class="fb-row"><span>{{ 'Stock' | t }}</span><span class="fb-big">{{ p.quantiteStock }}</span></div>
        <div class="fb-row"><span>{{ 'Seuil de quantité' | t }}</span><span [class.text-warning]="p.quantiteStock > 0 && p.quantiteStock <= p.seuilQuantite">{{ p.seuilQuantite }}</span></div>
        <div class="fb-row"><span>{{ 'État' | t }}</span><span><dc-badge domaine="stock" [valeur]="p.statutStock" /></span></div>
        <div class="fb-row"><span>{{ 'Coût unitaire (CMUP)' | t }}</span><span>{{ p.prixAchatHT | tnd }}</span></div>
        <div class="fb-row"><span>{{ 'Valeur du stock' | t }}</span><span>{{ p.valeurStock | tnd }}</span></div>
        @if (auth.estAdmin()) {
          <div class="fb-row">
            <span></span>
            <a routerLink="/stock/mouvements" [queryParams]="{ produit: p.id, ref: p.reference }">{{ 'Écritures de stock' | t }}</a>
          </div>
        }
      </dc-factbox>
    }
  `,
})
export class ProduitFactboxComponent {
  readonly produit = input<Produit | null | undefined>(null);
  readonly auth = inject(AuthService);
}
