import { Component, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { RapportPowerBi } from '../../core/models';
import { PowerBiService } from '../../core/services/powerbi.service';
import { TPipe } from '../../core/i18n/t.pipe';
import { PowerBiExempleComponent } from './powerbi-exemple.component';

/**
 * Power BI > un tableau de bord ajouté dans Administration > Gestion Power BI.
 * Le rapport s'affiche dans un cadre à partir de son lien Power BI Service ;
 * un bouton l'ouvre aussi directement dans Power BI Service.
 */
@Component({
  selector: 'dc-reporting',
  imports: [TPipe, RouterLink, PowerBiExempleComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Power BI' | t }}</div>
        <div class="bc-title">
          <h1>{{ rapport()?.nom ?? '' }}</h1>
          @if (rapport()?.description; as d) { <span class="bc-count">{{ d }}</span> }
        </div>
      </div>

      @if (rapport(); as r) {
        <div class="cmdbar">
          <div class="cmd-groupe">
            @if (!exemple()) {
              <a class="cmd" [href]="r.lien" target="_blank" rel="noopener noreferrer"><i class="bi bi-box-arrow-up-right"></i> {{ 'Ouvrir dans Power BI Service' | t }}</a>
            }
            <button class="cmd" type="button" (click)="pleinEcran()"><i class="bi bi-arrows-fullscreen"></i> {{ 'Plein écran' | t }}</button>
            <button class="cmd" type="button" (click)="recharger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
            <span class="cmd-sep"></span>
            <a class="cmd" routerLink="/administration/powerbi"><i class="bi bi-gear"></i> {{ 'Gérer les tableaux' | t }}</a>
          </div>
        </div>
      }

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="powerbi">
        @if (exemple()) {
          <!-- Tableau d'exemple intégré (lien exemple:ventes) -->
          @if (afficheExemple()) { <dc-powerbi-exemple /> }
        } @else if (url(); as u) {
          <iframe #cadre [src]="u" [title]="rapport()?.nom ?? 'Power BI'" allowfullscreen></iframe>
        } @else if (!chargement()) {
          <div class="vide">
            <i class="bi bi-bar-chart-line"></i>
            <strong>{{ 'Tableau Power BI introuvable' | t }}</strong>
            <a routerLink="/administration/powerbi">{{ 'Gérer les tableaux' | t }}</a>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    /* Le rapport fait partie de la carte de la page (bordures et coins donnés par .bc-page) */
    .powerbi {
      height: calc(100vh - 210px);
      min-height: 440px;
      overflow: hidden;
      background: var(--bc-surface);
    }
    iframe { width: 100%; height: 100%; border: 0; display: block; }
    .vide {
      height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      color: var(--bc-muted);
    }
    .vide i { font-size: 32px; }
    .vide strong { color: var(--bc-text); }
  `,
})
export class ReportingComponent {
  private readonly service = inject(PowerBiService);
  private readonly sanitizer = inject(DomSanitizer);

  /** Identifiant du tableau, fourni par la route /reporting/:id. */
  readonly id = input.required<string>();
  readonly rapport = signal<RapportPowerBi | null>(null);
  readonly url = signal<SafeResourceUrl | null>(null);
  readonly chargement = signal(true);
  /** Tableau d'exemple intégré : rapport dessiné avec les données de l'application. */
  readonly exemple = signal(false);
  readonly afficheExemple = signal(true);

  constructor() {
    effect(() => this.charger(Number(this.id())));
  }

  private charger(id: number): void {
    this.chargement.set(true);
    this.rapport.set(null);
    this.url.set(null);
    this.service.lire(id).subscribe({
      next: (r) => {
        this.rapport.set(r);
        this.exemple.set(r.lien === 'exemple:ventes');
        // Lien saisi par l'administrateur, toujours en https (contrôlé par le serveur)
        if (!this.exemple()) this.url.set(this.sanitizer.bypassSecurityTrustResourceUrl(r.lien));
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
  }

  recharger(): void {
    const r = this.rapport();
    if (!r) return;
    if (this.exemple()) {
      // Recrée le rapport d'exemple : données relues
      this.afficheExemple.set(false);
      setTimeout(() => this.afficheExemple.set(true));
      return;
    }
    // Nouvelle URL (même lien) : le cadre recharge le rapport
    this.url.set(null);
    setTimeout(() => this.url.set(this.sanitizer.bypassSecurityTrustResourceUrl(r.lien)));
  }

  pleinEcran(): void {
    document.querySelector<HTMLElement>('.powerbi iframe, .powerbi dc-powerbi-exemple')?.requestFullscreen?.();
  }
}
