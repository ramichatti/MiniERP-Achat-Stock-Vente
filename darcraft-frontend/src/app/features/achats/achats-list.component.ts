import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommandeAchat, Fournisseur, Page, StatutCommandeAchat } from '../../core/models';
import { AchatService, FournisseurService } from '../../core/services/api.services';
import { debounce } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { FactboxComponent } from '../../shared/bc.components';
import { PaginatorComponent } from '../../shared/paginator.component';
import { TndPipe } from '../../shared/tnd.pipe';

@Component({
  selector: 'dc-achats-list',
  imports: [RouterLink, DatePipe, TndPipe, BadgeComponent, PaginatorComponent, FactboxComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">Achats</div>
        <div class="bc-title">
          <h1>Commandes d’achat</h1>
          <span class="bc-count">{{ resultat()?.totalElements ?? 0 }} documents</span>
        </div>
      </div>

      <div class="cmdbar">
        <a class="cmd" routerLink="/achats/nouvelle"><i class="bi bi-plus-lg"></i> Nouveau</a>
        <button class="cmd" [disabled]="!selection()" (click)="ouvrir(selection()!)"><i class="bi bi-eye"></i> Afficher</button>
        <button class="cmd" [disabled]="selection()?.statut !== 'BROUILLON'" (click)="modifier()"><i class="bi bi-pencil"></i> Modifier</button>
        <span class="cmd-sep"></span>
        <a class="cmd" routerLink="/fournisseurs"><i class="bi bi-building"></i> Fournisseurs</a>
        <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> Actualiser</button>
        <div class="cmd-search">
          <i class="bi bi-search"></i>
          <input placeholder="Rechercher (n°, fournisseur)" [value]="q()" (input)="rechercher($any($event.target).value)" />
        </div>
      </div>

      <div class="views">
        @for (s of statuts; track s.label) {
          <button [class.active]="statut() === s.valeur" (click)="changerStatut(s.valeur)">{{ s.label }}</button>
        }
      </div>

      <div class="filters">
        <span class="lbl">Fournisseur :</span>
        <select class="input" (change)="changerFournisseur(+$any($event.target).value || null)">
          <option value="">Tous</option>
          @for (f of fournisseurs(); track f.id) {
            <option [value]="f.id" [selected]="f.id === fournisseurId()">{{ f.raisonSociale }}</option>
          }
        </select>
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-body">
        <div class="bc-main">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Date commande</th>
                  <th>N° fournisseur</th>
                  <th>Nom du fournisseur</th>
                  <th>Date de réception prévue</th>
                  <th class="num">Montant HT</th>
                  <th class="num">Montant TTC</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                @for (c of resultat()?.content ?? []; track c.id) {
                  <tr [class.selected]="selection()?.id === c.id" [class.inactive]="c.statut === 'ANNULEE'" (click)="selectionner(c)" (dblclick)="ouvrir(c)">
                    <td><a class="mono" [routerLink]="['/achats', c.id]" (click)="$event.stopPropagation()">{{ c.numero }}</a></td>
                    <td>{{ c.dateCommande | date: 'dd/MM/yyyy' }}</td>
                    <td class="mono">{{ c.fournisseurCode }}</td>
                    <td>{{ c.fournisseurNom }}</td>
                    <td>
                      @if (c.statut === 'RECEPTIONNEE') {
                        <span class="text-success"><i class="bi bi-check2"></i> Reçue le {{ c.dateReception | date: 'dd/MM/yyyy' }}</span>
                      } @else {
                        {{ c.dateLivraisonPrevue ? (c.dateLivraisonPrevue | date: 'dd/MM/yyyy') : '' }}
                      }
                    </td>
                    <td class="num">{{ c.totalHT | tnd: false }}</td>
                    <td class="num fw-600">{{ c.totalTTC | tnd: false }}</td>
                    <td><dc-badge domaine="achat" [valeur]="c.statut" /></td>
                  </tr>
                } @empty {
                  <tr><td colspan="8"><div class="empty"><i class="bi bi-cart"></i>Aucune commande à afficher</div></td></tr>
                }
              </tbody>
            </table>
          </div>
          <dc-paginator [page]="page()" [pages]="resultat()?.totalPages ?? 0" [total]="resultat()?.totalElements ?? 0" [taille]="taille" libelle="commandes" (pageChange)="allerPage($event)" />
        </div>

        <aside class="factbox-pane">
          <dc-factbox titre="Détails fournisseur">
            @if (detail(); as c) {
              <div class="fb-row"><span>N°</span><span class="mono">{{ c.fournisseurCode }}</span></div>
              <div class="fb-row"><span>Nom</span><span>{{ c.fournisseurNom }}</span></div>
              @if (c.fournisseurMatricule) { <div class="fb-row"><span>Matricule fiscal</span><span class="mono">{{ c.fournisseurMatricule }}</span></div> }
              @if (c.fournisseurTelephone) { <div class="fb-row"><span>Téléphone</span><span>{{ c.fournisseurTelephone }}</span></div> }
              @if (c.fournisseurAdresse) { <div class="fb-row"><span>Adresse</span><span>{{ c.fournisseurAdresse }}</span></div> }
            } @else {
              <div class="fb-empty">Sélectionnez une commande.</div>
            }
          </dc-factbox>
          @if (detail(); as c) {
            <dc-factbox titre="Lignes">
              @for (l of c.lignes; track l.id) {
                <div class="fb-row"><span>{{ l.quantite }} × {{ l.produitDesignation }}</span><span>{{ l.montantTTC | tnd: false }}</span></div>
              }
            </dc-factbox>
            <dc-factbox titre="Statistiques">
              <div class="fb-row"><span>Montant HT</span><span>{{ c.totalHT | tnd }}</span></div>
              <div class="fb-row"><span>TVA</span><span>{{ c.totalTVA | tnd }}</span></div>
              <div class="fb-row"><span>Montant TTC</span><span class="fb-big">{{ c.totalTTC | tnd }}</span></div>
              <div class="fb-row"><span>Créée par</span><span>{{ c.creePar }}</span></div>
              @if (c.receptionnePar) { <div class="fb-row"><span>Réceptionnée par</span><span>{{ c.receptionnePar }}</span></div> }
            </dc-factbox>
          }
        </aside>
      </div>
    </div>
  `,
})
export class AchatsListComponent {
  private readonly service = inject(AchatService);
  private readonly fournisseurService = inject(FournisseurService);
  private readonly router = inject(Router);

  readonly statutParam = input<string | undefined>(undefined, { alias: 'statut' });
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });
  readonly fournisseurParam = input<string | undefined>(undefined, { alias: 'fournisseur' });

  readonly statuts: { valeur: StatutCommandeAchat | null; label: string }[] = [
    { valeur: null, label: 'Toutes' },
    { valeur: 'BROUILLON', label: 'Brouillons' },
    { valeur: 'VALIDEE', label: 'À réceptionner' },
    { valeur: 'RECEPTIONNEE', label: 'Réceptionnées' },
    { valeur: 'ANNULEE', label: 'Annulées' },
  ];

  readonly resultat = signal<Page<CommandeAchat> | null>(null);
  readonly fournisseurs = signal<Fournisseur[]>([]);
  readonly chargement = signal(false);
  readonly selection = signal<CommandeAchat | null>(null);
  readonly detail = signal<CommandeAchat | null>(null);
  readonly q = signal('');
  readonly statut = signal<StatutCommandeAchat | null>(null);
  readonly fournisseurId = signal<number | null>(null);
  readonly page = signal(0);
  readonly taille = 15;

  private readonly rechercheDifferee = debounce(() => {
    this.page.set(0);
    this.charger();
  });

  constructor() {
    this.fournisseurService.lister().subscribe((l) => this.fournisseurs.set(l));
    effect(() => {
      const statut = (this.statutParam() as StatutCommandeAchat | undefined) ?? null;
      const q = this.qParam() ?? '';
      const f = Number(this.fournisseurParam()) || null;
      untracked(() => {
        this.statut.set(statut);
        this.q.set(q);
        this.fournisseurId.set(f);
        this.page.set(0);
        this.charger();
      });
    });
  }

  charger(): void {
    this.chargement.set(true);
    this.service
      .rechercher({ q: this.q(), statut: this.statut(), fournisseurId: this.fournisseurId(), page: this.page(), size: this.taille })
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.selectionner(r.content.find((c) => c.id === this.selection()?.id) ?? r.content[0] ?? null);
          this.chargement.set(false);
        },
        error: () => this.chargement.set(false),
      });
  }

  selectionner(c: CommandeAchat | null): void {
    this.selection.set(c);
    if (!c) {
      this.detail.set(null);
      return;
    }
    if (this.detail()?.id === c.id) return;
    this.service.trouver(c.id).subscribe((d) => {
      if (this.selection()?.id === d.id) this.detail.set(d);
    });
  }

  rechercher(v: string): void {
    this.q.set(v);
    this.rechercheDifferee();
  }

  changerStatut(s: StatutCommandeAchat | null): void {
    this.statut.set(s);
    this.page.set(0);
    this.charger();
  }

  changerFournisseur(id: number | null): void {
    this.fournisseurId.set(id);
    this.page.set(0);
    this.charger();
  }

  allerPage(p: number): void {
    this.page.set(p);
    this.charger();
  }

  ouvrir(c: CommandeAchat): void {
    this.router.navigate(['/achats', c.id]);
  }

  modifier(): void {
    const c = this.selection();
    if (c) this.router.navigate(['/achats', c.id, 'modifier']);
  }
}
