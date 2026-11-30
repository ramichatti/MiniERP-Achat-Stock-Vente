import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Produit } from '../core/models';
import { BadgeComponent } from './badge.component';
import { FactboxComponent } from './bc.components';
import { TndPipe } from './tnd.pipe';
import { TPipe } from '../core/i18n/t.pipe';

/** FactBox « Détails de l'article » réutilisée dans les listes et les documents. */
@Component({
  selector: 'dc-produit-factbox',
  imports: [TPipe, FactboxComponent, TndPipe, DecimalPipe, BadgeComponent, RouterLink],
  template: `
    <dc-factbox titre="Détails de l'article">
      @if (produit(); as p) {
        <div class="fb-row"><span>{{ 'N°' | t }}</span><span class="mono">{{ p.reference }}</span></div>
        <div class="fb-row"><span>{{ 'Description' | t }}</span><span>{{ p.designation }}</span></div>
        <div class="fb-row"><span>{{ 'Catégorie' | t }}</span><span>{{ p.categorieNom }}</span></div>
        @if (p.origine) { <div class="fb-row"><span>{{ 'Origine' | t }}</span><span>{{ p.origine }}</span></div> }
        @if (p.matiere) { <div class="fb-row"><span>{{ 'Matière' | t }}</span><span>{{ p.matiere }}</span></div> }
        <div class="fb-row"><span>{{ 'Fournisseur' | t }}</span><span>{{ p.fournisseurNom ?? '—' }}</span></div>
      } @else {
        <div class="fb-empty">{{ 'Sélectionnez un article.' | t }}</div>
      }
    </dc-factbox>

    @if (produit(); as p) {
      <dc-factbox titre="Disponibilité">
        <div class="fb-row"><span>{{ 'Stock' | t }}</span><span class="fb-big">{{ p.quantiteStock }}</span></div>
        <div class="fb-row"><span>{{ 'Stock minimum' | t }}</span><span>{{ p.stockMinimum }}</span></div>
        <div class="fb-row"><span>{{ 'État' | t }}</span><span><dc-badge domaine="stock" [valeur]="p.statutStock" /></span></div>
        <div class="fb-row"><span>{{ 'Valeur du stock' | t }}</span><span>{{ p.valeurStock | tnd }}</span></div>
        <div class="fb-row">
          <span></span>
          <a routerLink="/stock/mouvements" [queryParams]="{ produit: p.id, ref: p.reference }">{{ 'Écritures de stock' | t }}</a>
        </div>
      </dc-factbox>

      <dc-factbox titre="Prix et marge">
        <div class="fb-row"><span>{{ 'Coût unitaire (CMUP)' | t }}</span><span>{{ p.prixAchatHT | tnd }}</span></div>
        <div class="fb-row"><span>{{ 'Prix de vente HT' | t }}</span><span>{{ p.prixVenteHT | tnd }}</span></div>
        <div class="fb-row"><span>{{ 'TVA' | t }}</span><span>{{ p.tauxTva }} %</span></div>
        <div class="fb-row"><span>{{ 'Prix de vente TTC' | t }}</span><span class="fw-600">{{ p.prixVenteTTC | tnd }}</span></div>
        <div class="fb-row">
          <span>{{ 'Marge' | t }}</span>
          <span [class.text-success]="p.margeHT > 0" [class.text-danger]="p.margeHT <= 0">
            {{ p.margeHT | tnd }} ({{ p.tauxMarge | number: '1.0-1' }} %)
          </span>
        </div>
      </dc-factbox>
    }
  `,
})
export class ProduitFactboxComponent {
  readonly produit = input<Produit | null | undefined>(null);
}
