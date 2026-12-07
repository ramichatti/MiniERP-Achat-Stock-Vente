import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { CategorieReclamation, PrioriteReclamation, Reclamation, StatutReclamation } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ReclamationService } from '../../core/services/reclamation.service';
import { ToastService } from '../../core/services/toast.service';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { debounce } from '../../core/utils';
import { AvatarComponent } from '../../shared/avatar.component';
import { FactboxComponent } from '../../shared/bc.components';
import { ModalComponent } from '../../shared/modal.component';

type Vue = 'toutes' | StatutReclamation;

const CATEGORIES: { code: CategorieReclamation; libelle: string; icone: string }[] = [
  { code: 'STOCK', libelle: 'Stock', icone: 'bi-box-seam' },
  { code: 'VENTE', libelle: 'Vente', icone: 'bi-cart3' },
  { code: 'MATERIEL', libelle: 'Matériel', icone: 'bi-pc-display' },
  { code: 'PAIE', libelle: 'Paie et commission', icone: 'bi-cash-coin' },
  { code: 'HORAIRES', libelle: 'Horaires', icone: 'bi-clock' },
  { code: 'AUTRE', libelle: 'Autre', icone: 'bi-three-dots' },
];

const PRIORITES: { code: PrioriteReclamation; libelle: string }[] = [
  { code: 'BASSE', libelle: 'Basse' },
  { code: 'NORMALE', libelle: 'Normale' },
  { code: 'HAUTE', libelle: 'Haute' },
  { code: 'URGENTE', libelle: 'Urgente' },
];

const STATUTS: Record<StatutReclamation, { libelle: string; badge: string; icone: string }> = {
  OUVERTE: { libelle: 'Ouverte', badge: 'badge-info', icone: 'bi-envelope-open' },
  EN_COURS: { libelle: 'En cours', badge: 'badge-warning', icone: 'bi-hourglass-split' },
  RESOLUE: { libelle: 'Résolue', badge: 'badge-success', icone: 'bi-check-circle' },
  REJETEE: { libelle: 'Rejetée', badge: 'badge-danger', icone: 'bi-x-circle' },
};

/**
 * Réclamations. L'employé crée les siennes et suit leur traitement (il peut annuler une réclamation
 * encore ouverte). L'administrateur voit toutes les réclamations : prise en charge, résolution ou rejet
 * avec une réponse, réouverture.
 */
@Component({
  selector: 'dc-reclamations',
  imports: [TPipe, DatePipe, AvatarComponent, FactboxComponent, ModalComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Réclamations' | t }}</div>
        <div class="bc-title">
          <h1>{{ (admin() ? 'Réclamations' : 'Mes réclamations') | t }}</h1>
          <span class="bc-count">{{ '{n} réclamation(s)' | t: { n: liste().length } }}</span>
        </div>
      </div>

      <div class="cmdbar">
        <div class="cmd-groupe">
          <button class="cmd" (click)="ouvrirCreation()"><i class="bi bi-plus-lg"></i> {{ 'Nouvelle réclamation' | t }}</button>
          @if (admin()) {
            <span class="cmd-sep"></span>
            <button class="cmd" [disabled]="selection()?.statut !== 'OUVERTE'" (click)="prendre(selection()!)"><i class="bi bi-person-check"></i> {{ 'Prendre en charge' | t }}</button>
            <button class="cmd" [disabled]="!selection() || cloturee(selection()!)" (click)="ouvrirReponse(selection()!, true)"><i class="bi bi-check2-circle"></i> {{ 'Résoudre' | t }}</button>
            <button class="cmd" [disabled]="!selection() || cloturee(selection()!)" (click)="ouvrirReponse(selection()!, false)"><i class="bi bi-x-circle"></i> {{ 'Rejeter' | t }}</button>
            <button class="cmd" [disabled]="!selection() || !cloturee(selection()!)" (click)="rouvrir(selection()!)"><i class="bi bi-arrow-counterclockwise"></i> {{ 'Rouvrir' | t }}</button>
            <button class="cmd danger" [disabled]="!selection()" (click)="supprimer(selection()!)"><i class="bi bi-trash"></i> {{ 'Supprimer' | t }}</button>
          } @else {
            <button class="cmd danger" [disabled]="selection()?.statut !== 'OUVERTE'" (click)="supprimer(selection()!)"><i class="bi bi-x-lg"></i> {{ 'Annuler la réclamation' | t }}</button>
          }
          <span class="cmd-sep"></span>
          <button class="cmd" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Actualiser' | t }}</button>
        </div>
        <div class="cmd-search">
          <i class="bi bi-search"></i>
          <input [placeholder]="(admin() ? 'Rechercher (n°, objet, employé)' : 'Rechercher (n°, objet)') | t" [value]="recherche()" (input)="rechercher($any($event.target).value)" />
        </div>
      </div>

      <div class="views">
        @for (v of vues; track v.id) {
          <button [class.active]="vue() === v.id" (click)="vue.set(v.id)">
            {{ v.libelle | t }}
            @if (compte(v.id); as n) { <span class="vue-compte">{{ n }}</span> }
          </button>
        }
      </div>

      @if (chargement()) { <div class="loading-bar"></div> }

      <div class="bc-body">
        <div class="bc-main">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>{{ 'N°' | t }}</th>
                  <th>{{ 'Objet' | t }}</th>
                  <th>{{ 'Catégorie' | t }}</th>
                  <th>{{ 'Priorité' | t }}</th>
                  @if (admin()) { <th>{{ 'Employé' | t }}</th> }
                  <th>{{ 'Statut' | t }}</th>
                  <th class="nowrap">{{ 'Date' | t }}</th>
                </tr>
              </thead>
              <tbody>
                @for (r of liste(); track r.id) {
                  <tr [class.selected]="selectionId() === r.id" (click)="selectionId.set(r.id)" (dblclick)="admin() && !cloturee(r) && ouvrirReponse(r, true)">
                    <td class="mono nowrap">{{ r.numero }}</td>
                    <td class="objet">{{ r.objet }}</td>
                    <td class="nowrap"><i class="bi" [class]="'bi ' + categorie(r.categorie).icone"></i> {{ categorie(r.categorie).libelle | t }}</td>
                    <td><span class="priorite" [attr.data-p]="r.priorite">{{ libellePriorite(r.priorite) | t }}</span></td>
                    @if (admin()) {
                      <td><span class="cellule-user"><dc-avatar [utilisateurId]="r.auteurId" [photoVersion]="r.auteurPhotoVersion" [nom]="r.auteur" [taille]="24" [badgeFaceId]="true" />{{ r.auteur }}</span></td>
                    }
                    <td><span class="badge" [class]="'badge ' + statut(r.statut).badge"><i class="bi" [class]="'bi ' + statut(r.statut).icone"></i> {{ statut(r.statut).libelle | t }}</span></td>
                    <td class="text-muted nowrap" [title]="r.createdAt | date: 'dd/MM/yyyy HH:mm'">{{ r.createdAt | date: 'dd/MM/yyyy' }}</td>
                  </tr>
                } @empty {
                  <tr><td [attr.colspan]="admin() ? 7 : 6">
                    <div class="empty">
                      <i class="bi bi-chat-square-text"></i>
                      {{ (admin() ? 'Aucune réclamation à afficher' : 'Vous n’avez aucune réclamation') | t }}
                      @if (!admin() && vue() === 'toutes' && !recherche()) {
                        <button class="btn btn-primary vide-bouton" (click)="ouvrirCreation()"><i class="bi bi-plus-lg"></i> {{ 'Nouvelle réclamation' | t }}</button>
                      }
                    </div>
                  </td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <aside class="factbox-pane">
          <dc-factbox titre="Détails de la réclamation">
            @if (selection(); as r) {
              <div class="fb-row"><span>{{ 'N°' | t }}</span><span class="mono">{{ r.numero }}</span></div>
              <div class="fb-row"><span>{{ 'Statut' | t }}</span><span><span class="badge" [class]="'badge ' + statut(r.statut).badge">{{ statut(r.statut).libelle | t }}</span></span></div>
              <div class="fb-row"><span>{{ 'Priorité' | t }}</span><span class="priorite" [attr.data-p]="r.priorite">{{ libellePriorite(r.priorite) | t }}</span></div>
              @if (admin()) { <div class="fb-row"><span>{{ 'Employé' | t }}</span><span>{{ r.auteur }}</span></div> }
              <p class="fb-texte"><strong>{{ r.objet }}</strong><br />{{ r.description }}</p>
            } @else {
              <div class="fb-empty">{{ 'Sélectionnez une réclamation.' | t }}</div>
            }
          </dc-factbox>
          @if (selection(); as r) {
            <dc-factbox titre="Suivi">
              <ol class="suivi">
                <li class="fait"><span class="pt"></span><div><strong>{{ 'Créée' | t }}</strong><small>{{ r.createdAt | date: 'dd/MM/yyyy HH:mm' }}</small></div></li>
                <li [class.fait]="!!r.datePriseEnCharge"><span class="pt"></span><div><strong>{{ 'Prise en charge' | t }}</strong>
                  <small>{{ r.datePriseEnCharge ? (r.datePriseEnCharge | date: 'dd/MM/yyyy HH:mm') : ('En attente' | t) }}@if (r.traitePar) { · {{ r.traitePar }} }</small></div></li>
                <li [class.fait]="!!r.dateCloture" [class.rejet]="r.statut === 'REJETEE'"><span class="pt"></span><div>
                  <strong>{{ (r.statut === 'REJETEE' ? 'Rejetée' : 'Résolue') | t }}</strong>
                  <small>{{ r.dateCloture ? (r.dateCloture | date: 'dd/MM/yyyy HH:mm') : '—' }}</small></div></li>
              </ol>
              @if (r.reponse) {
                <div class="reponse" [class.rejet]="r.statut === 'REJETEE'">
                  <span><i class="bi bi-reply"></i> {{ 'Réponse de l’administrateur' | t }}</span>
                  <p>{{ r.reponse }}</p>
                </div>
              }
            </dc-factbox>
          }
        </aside>
      </div>
    </div>

    <!-- ================= Nouvelle réclamation ================= -->
    <dc-modal [ouvert]="creationOuverte()" titre="Nouvelle réclamation" (fermer)="creationOuverte.set(false)">
      <form id="form-reclamation" class="formulaire" (submit)="$event.preventDefault(); creer()" novalidate>
        <div class="champ">
          <label for="rec-objet">{{ 'Objet' | t }} <span class="req">*</span></label>
          <input id="rec-objet" class="input" maxlength="120" [class.invalide]="tente() && !objet().trim()" [value]="objet()"
            [placeholder]="'ex : Écran de caisse en panne' | t" (input)="objet.set($any($event.target).value)" />
        </div>
        <div class="champ">
          <span class="lbl">{{ 'Catégorie' | t }} <span class="req">*</span></span>
          <div class="choix-categories">
            @for (c of categories; track c.code) {
              <button type="button" class="choix" [class.on]="categorieChoisie() === c.code" (click)="categorieChoisie.set(c.code)">
                <i class="bi" [class]="'bi ' + c.icone"></i> {{ c.libelle | t }}
              </button>
            }
          </div>
        </div>
        <div class="champ">
          <span class="lbl">{{ 'Priorité' | t }} <span class="req">*</span></span>
          <div class="choix-priorites">
            @for (p of priorites; track p.code) {
              <button type="button" class="choix priorite-choix" [attr.data-p]="p.code" [class.on]="prioriteChoisie() === p.code" (click)="prioriteChoisie.set(p.code)">{{ p.libelle | t }}</button>
            }
          </div>
        </div>
        <div class="champ">
          <label for="rec-desc">{{ 'Description' | t }} <span class="req">*</span></label>
          <textarea id="rec-desc" class="input" rows="5" maxlength="2000" [class.invalide]="tente() && !description().trim()" [value]="description()"
            [placeholder]="'Décrivez le problème : quoi, quand, où…' | t" (input)="description.set($any($event.target).value)"></textarea>
          <span class="compteur">{{ description().length }}/2000</span>
        </div>
        @if (tente() && (!objet().trim() || !description().trim())) {
          <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ 'L’objet et la description sont obligatoires' | t }}</div>
        }
      </form>
      <div modal-footer>
        <button class="btn btn-primary" type="submit" form="form-reclamation" [disabled]="envoi()">
          <i class="bi bi-send"></i> {{ 'Envoyer la réclamation' | t }}
        </button>
      </div>
    </dc-modal>

    <!-- ================= Réponse de l'administrateur (résoudre / rejeter) ================= -->
    <dc-modal [ouvert]="!!reponseCible()" [titre]="resolution() ? 'Résoudre la réclamation' : 'Rejeter la réclamation'" (fermer)="reponseCible.set(null)">
      @if (reponseCible(); as r) {
        <form id="form-reponse" class="formulaire" (submit)="$event.preventDefault(); repondre()" novalidate>
          <div class="rappel">
            <span class="mono">{{ r.numero }}</span> · <strong>{{ r.objet }}</strong>
            <p>{{ r.description }}</p>
            <small>{{ r.auteur }} · {{ r.createdAt | date: 'dd/MM/yyyy HH:mm' }}</small>
          </div>
          <div class="champ">
            <label for="rec-reponse">{{ 'Réponse à l’employé' | t }} <span class="req">*</span></label>
            <textarea id="rec-reponse" class="input" rows="4" maxlength="2000" [class.invalide]="tenteReponse() && !reponse().trim()" [value]="reponse()"
              [placeholder]="(resolution() ? 'ex : Écran remplacé ce matin.' : 'ex : Demande hors procédure, voir avec le responsable.') | t"
              (input)="reponse.set($any($event.target).value)"></textarea>
            @if (tenteReponse() && !reponse().trim()) {
              <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ 'La réponse est obligatoire' | t }}</div>
            }
          </div>
        </form>
      }
      <div modal-footer>
        <button class="btn" [class.btn-primary]="resolution()" [class.btn-danger]="!resolution()" type="submit" form="form-reponse" [disabled]="envoi()">
          <i class="bi" [class.bi-check2-circle]="resolution()" [class.bi-x-circle]="!resolution()"></i>
          {{ (resolution() ? 'Marquer comme résolue' : 'Rejeter') | t }}
        </button>
      </div>
    </dc-modal>
  `,
  styles: `
    .vue-compte {
      display: inline-grid; place-items: center; min-width: 18px; height: 18px; margin-inline-start: 6px; padding: 0 5px;
      border-radius: 99px; background: var(--bc-accent); color: #fff; font-size: 11px; font-weight: 700;
    }
    .objet { max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    td .bi { margin-inline-end: 3px; color: var(--bc-muted); }
    .badge .bi { color: inherit; }
    .priorite { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 600; }
    .priorite::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--c, var(--bc-muted-2)); }
    [data-p='BASSE'] { --c: var(--bc-muted-2); }
    [data-p='NORMALE'] { --c: var(--bc-blue); }
    [data-p='HAUTE'] { --c: var(--bc-orange); }
    [data-p='URGENTE'] { --c: var(--bc-red-bar); color: var(--bc-red); }
    .vide-bouton { margin-top: 10px; }
    .fb-texte { margin: 8px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--bc-text-2); white-space: pre-line; }
    .suivi { list-style: none; margin: 4px 0 0; padding: 0; }
    .suivi li { position: relative; display: flex; gap: 10px; padding: 0 0 12px; }
    .suivi li:not(:last-child)::after { content: ''; position: absolute; top: 14px; bottom: 0; inset-inline-start: 5px; width: 2px; background: var(--bc-border); }
    .suivi .pt { flex-shrink: 0; width: 12px; height: 12px; margin-top: 3px; border-radius: 50%; border: 2px solid var(--bc-border-strong); background: var(--bc-surface); }
    .suivi li.fait .pt { border-color: var(--bc-green); background: var(--bc-green); }
    .suivi li.fait.rejet .pt { border-color: var(--bc-red-bar); background: var(--bc-red-bar); }
    .suivi strong { display: block; font-size: 12.5px; }
    .suivi small { color: var(--bc-muted); font-size: 11.5px; }
    .reponse { margin-top: 4px; padding: 10px 12px; border-inline-start: 3px solid var(--bc-green); border-radius: 6px; background: var(--bc-green-bg); }
    .reponse.rejet { border-color: var(--bc-red-bar); background: var(--bc-red-bg); }
    .reponse span { font-size: 12px; font-weight: 600; color: var(--bc-text-2); }
    .reponse p { margin: 4px 0 0; font-size: 12.5px; white-space: pre-line; }
    .formulaire { display: flex; flex-direction: column; gap: 14px; }
    .champ { display: flex; flex-direction: column; gap: 6px; position: relative; }
    .champ label, .champ .lbl { font-size: 13px; font-weight: 600; }
    .req { color: var(--bc-red-bar); }
    .champ textarea { resize: vertical; }
    .compteur { align-self: flex-end; font-size: 11.5px; color: var(--bc-muted); }
    .choix-categories { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .choix-priorites { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .choix {
      display: flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 8px;
      border: 1px solid var(--bc-border); border-radius: 8px; background: var(--bc-surface); color: var(--bc-text-2);
      font: inherit; font-size: 12.5px; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease;
    }
    .choix:hover { border-color: var(--bc-accent); }
    .choix.on { border-color: var(--bc-accent); background: var(--bc-accent-soft); color: var(--bc-accent-hover); font-weight: 600; box-shadow: inset 0 0 0 1px var(--bc-accent); }
    .priorite-choix.on { border-color: var(--c); background: color-mix(in srgb, var(--c) 12%, var(--bc-surface)); color: var(--bc-text); box-shadow: inset 0 0 0 1px var(--c); }
    .rappel { padding: 10px 12px; border-radius: 8px; background: var(--bc-bg-2); font-size: 13px; }
    .rappel p { margin: 6px 0 4px; color: var(--bc-text-2); white-space: pre-line; }
    .rappel small { color: var(--bc-muted); }
    @media (max-width: 560px) {
      .choix-categories { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .choix-priorites { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `,
})
export class ReclamationsComponent {
  private readonly service = inject(ReclamationService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** ?nouvelle=oui : ouvre directement le formulaire (menu « Nouvelle réclamation »). */
  readonly nouvelle = input<string | undefined>();

  readonly admin = this.auth.estAdmin;
  readonly categories = CATEGORIES;
  readonly priorites = PRIORITES;
  readonly vues: { id: Vue; libelle: string }[] = [
    { id: 'toutes', libelle: 'Toutes' },
    { id: 'OUVERTE', libelle: 'Ouvertes' },
    { id: 'EN_COURS', libelle: 'En cours' },
    { id: 'RESOLUE', libelle: 'Résolues' },
    { id: 'REJETEE', libelle: 'Rejetées' },
  ];

  readonly liste = signal<Reclamation[]>([]);
  readonly chargement = signal(true);
  readonly vue = signal<Vue>('toutes');
  readonly recherche = signal('');
  readonly selectionId = signal<number | null>(null);
  readonly selection = computed(() => this.liste().find((r) => r.id === this.selectionId()) ?? null);

  // Création
  readonly creationOuverte = signal(false);
  readonly objet = signal('');
  readonly description = signal('');
  readonly categorieChoisie = signal<CategorieReclamation>('AUTRE');
  readonly prioriteChoisie = signal<PrioriteReclamation>('NORMALE');
  readonly tente = signal(false);
  readonly envoi = signal(false);

  // Réponse (résolution / rejet)
  readonly reponseCible = signal<Reclamation | null>(null);
  readonly resolution = signal(true);
  readonly reponse = signal('');
  readonly tenteReponse = signal(false);

  private readonly rechercheDifferee = debounce((q: string) => {
    this.recherche.set(q);
  }, 300);

  constructor() {
    effect(() => {
      // Rechargé quand la vue ou la recherche change
      this.vue();
      this.recherche();
      this.charger();
    });
    effect(() => {
      if (this.nouvelle() === 'oui') {
        queueMicrotask(() => {
          this.ouvrirCreation();
          this.router.navigate([], { queryParams: { nouvelle: null }, queryParamsHandling: 'merge', replaceUrl: true });
        });
      }
    });
  }

  charger(): void {
    this.chargement.set(true);
    const v = this.vue();
    this.service.rechercher(v === 'toutes' ? null : v, this.recherche()).subscribe({
      next: (p) => {
        this.liste.set(p.content);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false),
    });
    this.service.rafraichirCompteurs();
  }

  rechercher(q: string): void {
    this.rechercheDifferee(q);
  }

  compte(v: Vue): number {
    const c = this.service.compteurs();
    if (!c) return 0;
    return v === 'OUVERTE' ? c.ouvertes : v === 'EN_COURS' ? c.enCours : 0;
  }

  categorie(code: CategorieReclamation) {
    return CATEGORIES.find((c) => c.code === code) ?? CATEGORIES[CATEGORIES.length - 1];
  }

  libellePriorite(code: PrioriteReclamation): string {
    return PRIORITES.find((p) => p.code === code)?.libelle ?? code;
  }

  statut(code: StatutReclamation) {
    return STATUTS[code];
  }

  cloturee(r: Reclamation): boolean {
    return r.statut === 'RESOLUE' || r.statut === 'REJETEE';
  }

  ouvrirCreation(): void {
    this.objet.set('');
    this.description.set('');
    this.categorieChoisie.set('AUTRE');
    this.prioriteChoisie.set('NORMALE');
    this.tente.set(false);
    this.creationOuverte.set(true);
    setTimeout(() => document.getElementById('rec-objet')?.focus(), 50);
  }

  creer(): void {
    this.tente.set(true);
    if (!this.objet().trim() || !this.description().trim()) return;
    this.envoi.set(true);
    this.service
      .creer({ objet: this.objet().trim(), description: this.description().trim(), categorie: this.categorieChoisie(), priorite: this.prioriteChoisie() })
      .subscribe({
        next: (r) => {
          this.envoi.set(false);
          this.creationOuverte.set(false);
          this.toast.success(t('Réclamation {n} envoyée à l’administrateur', { n: r.numero }));
          this.charger();
          this.selectionId.set(r.id);
        },
        error: () => this.envoi.set(false),
      });
  }

  prendre(r: Reclamation): void {
    this.service.prendre(r.id).subscribe((maj) => {
      this.toast.success(t('Réclamation {n} prise en charge', { n: maj.numero }));
      this.remplacer(maj);
    });
  }

  ouvrirReponse(r: Reclamation, resolution: boolean): void {
    this.resolution.set(resolution);
    this.reponse.set('');
    this.tenteReponse.set(false);
    this.reponseCible.set(r);
    setTimeout(() => document.getElementById('rec-reponse')?.focus(), 50);
  }

  repondre(): void {
    const r = this.reponseCible();
    if (!r) return;
    this.tenteReponse.set(true);
    if (!this.reponse().trim()) return;
    this.envoi.set(true);
    const appel = this.resolution() ? this.service.resoudre(r.id, this.reponse().trim()) : this.service.rejeter(r.id, this.reponse().trim());
    appel.subscribe({
      next: (maj) => {
        this.envoi.set(false);
        this.reponseCible.set(null);
        this.toast.success(t(maj.statut === 'RESOLUE' ? 'Réclamation {n} résolue' : 'Réclamation {n} rejetée', { n: maj.numero }));
        this.remplacer(maj);
      },
      error: () => this.envoi.set(false),
    });
  }

  rouvrir(r: Reclamation): void {
    this.service.rouvrir(r.id).subscribe((maj) => {
      this.toast.success(t('Réclamation {n} rouverte', { n: maj.numero }));
      this.remplacer(maj);
    });
  }

  async supprimer(r: Reclamation): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t(this.admin() ? 'Supprimer la réclamation' : 'Annuler la réclamation'),
      message: t('Supprimer la réclamation {n} « {objet} » ?', { n: r.numero, objet: r.objet }),
      libelleConfirmer: t(this.admin() ? 'Supprimer' : 'Annuler la réclamation'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(r.id).subscribe(() => {
      this.toast.success(t('Réclamation {n} supprimée', { n: r.numero }));
      this.selectionId.set(null);
      this.charger();
    });
  }

  /** Met à jour la ligne ; la retire si elle ne correspond plus à l'onglet ouvert. */
  private remplacer(maj: Reclamation): void {
    const v = this.vue();
    this.liste.update((l) => (v !== 'toutes' && maj.statut !== v ? l.filter((x) => x.id !== maj.id) : l.map((x) => (x.id === maj.id ? maj : x))));
  }
}
