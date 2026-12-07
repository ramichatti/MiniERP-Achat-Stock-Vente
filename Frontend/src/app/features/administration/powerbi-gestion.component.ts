import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RapportPowerBi } from '../../core/models';
import { ConfirmService } from '../../core/services/confirm.service';
import { PowerBiService } from '../../core/services/powerbi.service';
import { ToastService } from '../../core/services/toast.service';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { ModalComponent } from '../../shared/modal.component';

type Filtre = 'tous' | 'actifs' | 'inactifs';

/** Nature d'un lien Power BI : intégrable dans la page, ou seulement ouvrable dans Power BI Service. */
type TypeLien = 'integrable' | 'service' | 'autre';

function typeLien(lien: string): TypeLien {
  const l = lien.trim().toLowerCase();
  if (/^https:\/\/app\.powerbi\.com\/(view\?r=|reportembed|rdlembed)/.test(l)) return 'integrable';
  if (/^https:\/\/app\.powerbi\.com\//.test(l)) return 'service';
  return 'autre';
}

/**
 * Administration > Gestion Power BI : l'administrateur ajoute les tableaux de bord publiés sur Power BI Service.
 * Chaque tableau actif apparaît dans le menu « Power BI » ; désactivé, il disparaît du menu sans être supprimé.
 */
@Component({
  selector: 'dc-powerbi-gestion',
  imports: [TPipe, DatePipe, RouterLink, ModalComponent],
  template: `
    <div class="pbi">
      <!-- ================= En-tête ================= -->
      <header class="pbi-hero">
        <div class="pbi-hero-texte">
          <span class="pbi-crumb">{{ 'Administration' | t }}</span>
          <h1><span class="pbi-logo"><i class="bi bi-bar-chart-line-fill"></i></span> {{ 'Power BI' | t }}</h1>
          <p>{{ 'Ajoutez vos rapports Power BI Service : chaque tableau actif apparaît dans le menu Power BI.' | t }}</p>
        </div>
        <button class="btn btn-primary pbi-ajouter" (click)="ouvrir()"><i class="bi bi-plus-lg"></i> {{ 'Ajouter un tableau' | t }}</button>
      </header>

      <section class="pbi-stats">
        <button type="button" class="stat" [class.actif]="filtre() === 'tous'" (click)="filtre.set('tous')">
          <span class="stat-ico total"><i class="bi bi-collection"></i></span>
          <span><strong>{{ rapports().length }}</strong><small>{{ 'Tableaux' | t }}</small></span>
        </button>
        <button type="button" class="stat" [class.actif]="filtre() === 'actifs'" (click)="filtre.set('actifs')">
          <span class="stat-ico ok"><i class="bi bi-eye"></i></span>
          <span><strong>{{ nbActifs() }}</strong><small>{{ 'Dans le menu' | t }}</small></span>
        </button>
        <button type="button" class="stat" [class.actif]="filtre() === 'inactifs'" (click)="filtre.set('inactifs')">
          <span class="stat-ico off"><i class="bi bi-eye-slash"></i></span>
          <span><strong>{{ rapports().length - nbActifs() }}</strong><small>{{ 'Désactivés' | t }}</small></span>
        </button>
      </section>

      @if (chargement()) { <div class="loading-bar"></div> }

      @if (erreur()) {
        <div class="pbi-erreur">
          <i class="bi bi-plug"></i>
          <div>
            <strong>{{ 'Impossible de charger les tableaux Power BI' | t }}</strong>
            <span>{{ 'Le serveur ne répond pas ou n’est pas à jour : redémarrez le backend puis réessayez.' | t }}</span>
          </div>
          <button class="btn" (click)="charger()"><i class="bi bi-arrow-clockwise"></i> {{ 'Réessayer' | t }}</button>
        </div>
      }

      <!-- ================= Barre d'outils ================= -->
      @if (rapports().length) {
        <div class="pbi-outils">
          <div class="pbi-recherche">
            <i class="bi bi-search"></i>
            <input [placeholder]="'Rechercher un tableau' | t" [value]="recherche()" (input)="recherche.set($any($event.target).value)" />
          </div>
          <button class="btn-icon" type="button" (click)="charger()" [title]="'Actualiser' | t" [attr.aria-label]="'Actualiser' | t"><i class="bi bi-arrow-clockwise"></i></button>
        </div>
      }

      <!-- ================= Tableaux ================= -->
      <div class="pbi-grille">
        @for (r of filtres(); track r.id) {
          <article class="pbi-carte" [class.inactif]="!r.actif">
            <div class="carte-bandeau">
              <span class="carte-ico"><i class="bi bi-bar-chart-line-fill"></i></span>
              <label class="interrupteur" [title]="(r.actif ? 'Retirer du menu' : 'Afficher dans le menu') | t">
                <input type="checkbox" role="switch" [checked]="r.actif" [disabled]="bascule() === r.id" (change)="basculer(r)" [attr.aria-label]="'Afficher dans le menu' | t" />
                <span class="piste"><span class="pouce"></span></span>
                <span class="etat">{{ (r.actif ? 'Dans le menu' : 'Désactivé') | t }}</span>
              </label>
            </div>
            <div class="carte-corps">
              <h3 [title]="r.nom">{{ r.nom }}</h3>
              <p class="carte-desc">{{ r.description || ('Aucune description' | t) }}</p>
              <div class="carte-lien">
                @switch (type(r.lien)) {
                  @case ('integrable') { <span class="puce ok" [title]="'S’affiche dans l’application' | t"><i class="bi bi-check-circle-fill"></i> {{ 'Intégré' | t }}</span> }
                  @case ('service') { <span class="puce warn" [title]="'S’ouvre seulement dans Power BI Service' | t"><i class="bi bi-box-arrow-up-right"></i> {{ 'Service' | t }}</span> }
                  @default { <span class="puce"><i class="bi bi-link-45deg"></i> {{ 'Lien' | t }}</span> }
                }
                <span class="mono url" [title]="r.lien">{{ r.lien }}</span>
                <button type="button" class="btn-icon petit" (click)="copier(r.lien)" [title]="'Copier le lien' | t" [attr.aria-label]="'Copier le lien' | t"><i class="bi bi-copy"></i></button>
              </div>
            </div>
            <footer class="carte-pied">
              <span class="date"><i class="bi bi-calendar3"></i> {{ r.createdAt | date: 'dd/MM/yyyy' }}</span>
              <div class="actions">
                <a class="btn btn-voir" [routerLink]="['/reporting', r.id]"><i class="bi bi-play-fill"></i> {{ 'Ouvrir' | t }}</a>
                <button type="button" class="btn-icon" (click)="ouvrir(r)" [title]="'Modifier' | t" [attr.aria-label]="'Modifier' | t"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn-icon danger" (click)="supprimer(r)" [title]="'Supprimer' | t" [attr.aria-label]="'Supprimer' | t"><i class="bi bi-trash3"></i></button>
              </div>
            </footer>
          </article>
        } @empty {
          @if (!chargement() && !erreur()) {
            @if (rapports().length) {
              <div class="pbi-vide petit"><i class="bi bi-search"></i> {{ 'Aucun tableau ne correspond.' | t }}</div>
            } @else {
              <div class="pbi-vide">
                <div class="vide-illu"><i class="bi bi-bar-chart-line-fill"></i></div>
                <strong>{{ 'Aucun tableau Power BI pour l’instant' | t }}</strong>
                <span>{{ 'Ajoutez votre premier rapport : il apparaîtra aussitôt dans le menu Power BI.' | t }}</span>
                <button class="btn btn-primary" (click)="ouvrir()"><i class="bi bi-plus-lg"></i> {{ 'Ajouter un tableau' | t }}</button>
              </div>
            }
          }
        }
      </div>

      <!-- ================= Aide ================= -->
      <details class="pbi-aide" [open]="!rapports().length">
        <summary><i class="bi bi-lightbulb"></i> {{ 'Comment obtenir le lien Power BI ?' | t }}</summary>
        <ol>
          <li>{{ 'Ouvrez le rapport dans Power BI Service (app.powerbi.com).' | t }}</li>
          <li>{{ 'Menu Fichier › Incorporer le rapport › Publier sur le web (ou Site web ou portail).' | t }}</li>
          <li>{{ 'Copiez le lien proposé (https://app.powerbi.com/view?r=…) et collez-le ici.' | t }}</li>
        </ol>
        <p class="aide-note"><i class="bi bi-info-circle"></i> {{ 'Un lien copié depuis la barre d’adresse s’ouvre seulement dans Power BI Service : Power BI refuse de l’afficher dans une autre application.' | t }}</p>
      </details>
    </div>

    <!-- ================= Formulaire ================= -->
    <dc-modal [ouvert]="formOuvert()" [titre]="edition() ? 'Modifier le tableau Power BI' : 'Ajouter un tableau Power BI'" (fermer)="formOuvert.set(false)">
      <form id="form-pbi" class="pbi-form" (submit)="$event.preventDefault(); enregistrer()" novalidate>
        <div class="champ">
          <label for="pbi-nom">{{ 'Nom' | t }} <span class="req">*</span></label>
          <div class="saisie">
            <i class="bi bi-type"></i>
            <input id="pbi-nom" class="input" maxlength="100" [class.invalide]="tente() && !nom().trim()" [value]="nom()"
              [placeholder]="'ex : Dashboard Vente' | t" (input)="nom.set($any($event.target).value)" />
          </div>
          @if (tente() && !nom().trim()) { <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ 'Le nom est obligatoire' | t }}</div> }
        </div>
        <div class="champ">
          <label for="pbi-desc">{{ 'Description' | t }} <span class="facultatif">{{ 'facultatif' | t }}</span></label>
          <div class="saisie">
            <i class="bi bi-card-text"></i>
            <input id="pbi-desc" class="input" maxlength="255" [value]="description()"
              [placeholder]="'ex : Chiffre d’affaires par mois et par catégorie' | t" (input)="description.set($any($event.target).value)" />
          </div>
        </div>
        <div class="champ">
          <label for="pbi-lien">{{ 'Lien Power BI Service' | t }} <span class="req">*</span></label>
          <textarea id="pbi-lien" class="input mono" rows="3" maxlength="2000" [class.invalide]="tente() && erreurLien()" [value]="lien()"
            placeholder="https://app.powerbi.com/view?r=…" (input)="lien.set($any($event.target).value)"></textarea>
          @if (tente() && erreurLien(); as e) {
            <div class="field-error"><i class="bi bi-exclamation-circle"></i> {{ e }}</div>
          } @else if (lien().trim() && !erreurLien()) {
            @switch (type(lien())) {
              @case ('integrable') { <div class="indice ok"><i class="bi bi-check-circle-fill"></i> {{ 'Lien intégrable : le rapport s’affichera dans l’application.' | t }}</div> }
              @case ('service') { <div class="indice warn"><i class="bi bi-exclamation-triangle-fill"></i> {{ 'Ce lien s’ouvrira dans Power BI Service. Pour l’afficher dans l’application, utilisez « Publier sur le web ».' | t }}</div> }
              @default { <div class="indice warn"><i class="bi bi-info-circle-fill"></i> {{ 'Ce lien ne vient pas de app.powerbi.com : vérifiez qu’il s’agit bien d’un rapport Power BI.' | t }}</div> }
            }
          }
        </div>
        <label class="option-menu">
          <span class="interrupteur">
            <input type="checkbox" role="switch" [checked]="actif()" (change)="actif.set($any($event.target).checked)" />
            <span class="piste"><span class="pouce"></span></span>
          </span>
          <span>
            <strong>{{ 'Afficher dans le menu Power BI' | t }}</strong>
            <small>{{ 'Désactivé, le tableau est conservé mais masqué du menu.' | t }}</small>
          </span>
        </label>
      </form>
      <div modal-footer>
        <button class="btn" type="button" (click)="formOuvert.set(false)">{{ 'Annuler' | t }}</button>
        <button class="btn btn-primary" type="submit" form="form-pbi" [disabled]="enregistrement()">
          <i class="bi" [class.bi-check-lg]="!enregistrement()" [class.bi-hourglass-split]="enregistrement()"></i> {{ (edition() ? 'Enregistrer' : 'Ajouter') | t }}
        </button>
      </div>
    </dc-modal>
  `,
  styles: `
    :host { display: block; }
    .pbi { max-width: 1280px; margin: 0 auto; padding: 24px 28px 44px; display: flex; flex-direction: column; gap: 18px; }

    /* En-tête */
    .pbi-hero {
      position: relative; overflow: hidden;
      display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
      padding: 22px 24px; border-radius: 14px; border: 1px solid var(--bc-border);
      background:
        radial-gradient(circle at 100% 0%, rgb(242 200 17 / 22%), transparent 45%),
        linear-gradient(135deg, var(--bc-surface), var(--bc-accent-soft));
    }
    .pbi-crumb { font-size: 11.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--bc-muted); }
    .pbi-hero h1 { display: flex; align-items: center; gap: 12px; margin: 6px 0 4px; font-size: 24px; font-weight: 700; }
    .pbi-hero p { margin: 0; color: var(--bc-muted); font-size: 13.5px; }
    .pbi-logo {
      width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center;
      background: #f2c811; color: #252423; font-size: 19px; box-shadow: 0 4px 12px rgb(242 200 17 / 35%);
    }
    .pbi-ajouter { height: 38px; padding: 0 16px; border-radius: 8px; font-weight: 600; }
    .pbi-ajouter i, .btn i { margin-inline-end: 4px; }

    /* Statistiques (servent aussi de filtres) */
    .pbi-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .stat {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px; text-align: start;
      border: 1px solid var(--bc-border); border-radius: 12px; background: var(--bc-surface); color: var(--bc-text);
      cursor: pointer; font: inherit; transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .stat:hover { border-color: var(--bc-border-strong); }
    .stat.actif { border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); }
    .stat strong { display: block; font-size: 20px; line-height: 1.1; }
    .stat small { color: var(--bc-muted); font-size: 12.5px; }
    .stat-ico { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; font-size: 17px; }
    .stat-ico.total { background: var(--bc-accent-light); color: var(--bc-accent); }
    .stat-ico.ok { background: var(--bc-green-bg); color: var(--bc-green); }
    .stat-ico.off { background: var(--bc-hover); color: var(--bc-muted); }

    /* Erreur de chargement */
    .pbi-erreur {
      display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 12px;
      background: var(--bc-red-bg); color: var(--bc-red-texte); border-inline-start: 4px solid var(--bc-red-bar);
    }
    .pbi-erreur > i { font-size: 22px; color: var(--bc-red); }
    .pbi-erreur div { flex: 1; display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
    .pbi-erreur strong { font-size: 14px; }

    /* Outils */
    .pbi-outils { display: flex; align-items: center; gap: 8px; }
    .pbi-recherche { position: relative; flex: 1; max-width: 360px; }
    .pbi-recherche i { position: absolute; inset-inline-start: 12px; top: 50%; transform: translateY(-50%); color: var(--bc-muted); }
    .pbi-recherche input {
      width: 100%; height: 36px; padding-inline: 36px 12px; border-radius: 8px;
      border: 1px solid var(--bc-border-strong); background: var(--bc-surface); color: var(--bc-text); font: inherit; font-size: 13.5px;
    }
    .pbi-recherche input:focus { outline: none; border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); }

    /* Cartes */
    .pbi-grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    .pbi-carte {
      display: flex; flex-direction: column; min-width: 0; overflow: hidden;
      border: 1px solid var(--bc-border); border-radius: 14px; background: var(--bc-surface);
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .pbi-carte:hover { transform: translateY(-2px); border-color: var(--bc-border-strong); box-shadow: 0 8px 22px rgb(0 0 0 / 8%); }
    .carte-bandeau {
      display: flex; align-items: center; justify-content: space-between; padding: 14px 16px;
      background: linear-gradient(135deg, #f2c811 0%, #e8a200 100%);
    }
    .pbi-carte.inactif .carte-bandeau { background: linear-gradient(135deg, var(--bc-hover), var(--bc-border)); }
    .carte-ico {
      width: 36px; height: 36px; border-radius: 9px; display: grid; place-items: center;
      background: rgb(255 255 255 / 85%); color: #252423; font-size: 17px;
    }
    .carte-bandeau .etat { color: #252423; font-weight: 600; }
    .pbi-carte.inactif .carte-bandeau .etat { color: var(--bc-muted); }
    .carte-corps { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px 10px; flex: 1; min-width: 0; }
    .carte-corps h3 { margin: 0; font-size: 16px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .carte-desc { margin: 0; color: var(--bc-muted); font-size: 13px; line-height: 1.4; min-height: 18px; }
    .carte-lien {
      display: flex; align-items: center; gap: 8px; margin-top: 6px; padding: 6px 6px 6px 8px;
      border-radius: 8px; background: var(--bc-hover); min-width: 0;
    }
    .carte-lien .url { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; color: var(--bc-muted); }
    .puce {
      display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; padding: 2px 8px; border-radius: 999px;
      font-size: 11px; font-weight: 600; background: var(--bc-border); color: var(--bc-text);
    }
    .puce.ok { background: var(--bc-green-bg); color: var(--bc-green); }
    .puce.warn { background: var(--bc-amber-bg); color: var(--bc-amber); }
    .carte-pied {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 12px 12px 16px; border-top: 1px solid var(--bc-border);
    }
    .carte-pied .date { display: inline-flex; align-items: center; gap: 6px; color: var(--bc-muted); font-size: 12px; }
    .actions { display: flex; align-items: center; gap: 2px; }
    .btn-voir { height: 30px; padding: 0 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600; margin-inline-end: 4px; }
    .btn-icon.petit { width: 26px; height: 26px; font-size: 12px; }
    .btn-icon.danger:hover { color: var(--bc-red-bar); background: var(--bc-red-bg); }

    /* Interrupteur */
    .interrupteur { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 12.5px; position: relative; }
    .interrupteur input { position: absolute; opacity: 0; width: 1px; height: 1px; }
    .piste { position: relative; flex-shrink: 0; width: 38px; height: 22px; border-radius: 999px; background: var(--bc-border-strong); transition: background 0.18s ease; }
    .pouce { position: absolute; top: 3px; inset-inline-start: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform 0.18s ease; box-shadow: 0 1px 3px rgb(0 0 0 / 30%); }
    .interrupteur input:checked + .piste { background: var(--bc-green); }
    .carte-bandeau .interrupteur input:checked + .piste { background: #252423; }
    .interrupteur input:checked + .piste .pouce { transform: translateX(16px); }
    :host-context([dir='rtl']) .interrupteur input:checked + .piste .pouce { transform: translateX(-16px); }
    .interrupteur input:focus-visible + .piste { outline: 2px solid var(--bc-accent); outline-offset: 2px; }
    .interrupteur input:disabled + .piste { opacity: 0.6; }

    /* Vide */
    .pbi-vide {
      grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 52px 16px;
      border: 1.5px dashed var(--bc-border-strong); border-radius: 14px; color: var(--bc-muted); text-align: center; background: var(--bc-surface);
    }
    .pbi-vide.petit { flex-direction: row; justify-content: center; padding: 28px 16px; }
    .vide-illu {
      width: 72px; height: 72px; border-radius: 20px; display: grid; place-items: center; margin-bottom: 6px;
      background: linear-gradient(135deg, #f2c811, #e8a200); color: #252423; font-size: 32px;
      box-shadow: 0 10px 24px rgb(242 200 17 / 35%);
    }
    .pbi-vide strong { color: var(--bc-text); font-size: 16px; }
    .pbi-vide .btn { margin-top: 10px; height: 36px; padding: 0 16px; border-radius: 8px; }

    /* Aide */
    .pbi-aide { border: 1px solid var(--bc-border); border-radius: 12px; background: var(--bc-surface); padding: 0 16px; }
    .pbi-aide summary { display: flex; align-items: center; gap: 8px; padding: 12px 0; cursor: pointer; font-weight: 600; font-size: 13.5px; list-style: none; }
    .pbi-aide summary::-webkit-details-marker { display: none; }
    .pbi-aide summary i { color: var(--bc-amber-bar); }
    .pbi-aide summary::after { content: '\\F282'; font-family: 'bootstrap-icons'; margin-inline-start: auto; transition: transform 0.15s ease; }
    .pbi-aide[open] summary::after { transform: rotate(180deg); }
    .pbi-aide ol { margin: 0 0 8px; padding-inline-start: 22px; font-size: 13px; line-height: 1.8; }
    .aide-note { display: flex; gap: 6px; margin: 0 0 14px; color: var(--bc-muted); font-size: 12.5px; }

    /* Formulaire */
    .pbi-form { display: flex; flex-direction: column; gap: 16px; }
    .champ { display: flex; flex-direction: column; gap: 6px; }
    .champ label { font-size: 13px; font-weight: 600; }
    .champ .req { color: var(--bc-red-bar); }
    .facultatif { font-weight: 400; color: var(--bc-muted); font-size: 12px; }
    .saisie { position: relative; }
    .saisie i { position: absolute; inset-inline-start: 12px; top: 50%; transform: translateY(-50%); color: var(--bc-muted); }
    .champ .input { width: 100%; height: 38px; border-radius: 8px; }
    .saisie .input { padding-inline-start: 36px; }
    .champ textarea.input { height: auto; padding: 8px 10px; resize: vertical; font-size: 12.5px; }
    .champ .input:focus { border-color: var(--bc-accent); box-shadow: 0 0 0 3px var(--bc-accent-light); outline: none; }
    .champ .input.invalide { border-color: var(--bc-red-bar); }
    .field-error { display: flex; align-items: center; gap: 4px; }
    .indice { display: flex; align-items: flex-start; gap: 6px; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; line-height: 1.4; }
    .indice.ok { background: var(--bc-green-bg); color: var(--bc-green-texte); }
    .indice.ok i { color: var(--bc-green); }
    .indice.warn { background: var(--bc-amber-bg); color: var(--bc-amber-texte); }
    .indice.warn i { color: var(--bc-amber); }
    .option-menu {
      display: flex; align-items: center; gap: 12px; padding: 12px 14px; cursor: pointer;
      border: 1px solid var(--bc-border); border-radius: 10px; background: var(--bc-hover);
    }
    .option-menu > span:last-child { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
    .option-menu small { color: var(--bc-muted); font-size: 12px; }

    @media (max-width: 700px) {
      .pbi { padding: 16px 14px 32px; }
      .pbi-stats { grid-template-columns: minmax(0, 1fr); }
      .pbi-grille { grid-template-columns: minmax(0, 1fr); }
      .pbi-ajouter { width: 100%; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pbi-carte, .pouce, .piste { transition: none; }
      .pbi-carte:hover { transform: none; }
    }
  `,
})
export class PowerBiGestionComponent {
  private readonly service = inject(PowerBiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  readonly rapports = signal<RapportPowerBi[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal(false);
  readonly filtre = signal<Filtre>('tous');
  readonly recherche = signal('');
  /** Tableau dont l'activation est en cours (interrupteur bloqué). */
  readonly bascule = signal<number | null>(null);
  readonly nbActifs = computed(() => this.rapports().filter((r) => r.actif).length);

  readonly filtres = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    const f = this.filtre();
    return this.rapports().filter(
      (r) =>
        (f === 'tous' || (f === 'actifs') === r.actif) &&
        (!q || r.nom.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q)),
    );
  });

  // Formulaire
  readonly formOuvert = signal(false);
  readonly edition = signal<RapportPowerBi | null>(null);
  readonly nom = signal('');
  readonly description = signal('');
  readonly lien = signal('');
  readonly actif = signal(true);
  readonly tente = signal(false);
  readonly enregistrement = signal(false);

  readonly type = typeLien;

  readonly erreurLien = computed(() => {
    const l = this.lien().trim();
    if (!l) return t('Le lien est obligatoire');
    if (!/^https:\/\/\S+$/.test(l)) return t('Le lien doit commencer par https://');
    return null;
  });

  constructor() {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set(false);
    this.service.lister().subscribe({
      next: (l) => {
        this.rapports.set(l);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set(true);
        this.chargement.set(false);
      },
    });
  }

  ouvrir(r?: RapportPowerBi): void {
    this.edition.set(r ?? null);
    this.nom.set(r?.nom ?? '');
    this.description.set(r?.description ?? '');
    this.lien.set(r?.lien ?? '');
    this.actif.set(r?.actif ?? true);
    this.tente.set(false);
    this.formOuvert.set(true);
  }

  enregistrer(): void {
    this.tente.set(true);
    if (!this.nom().trim() || this.erreurLien()) return;
    const requete = { nom: this.nom().trim(), description: this.description().trim() || null, lien: this.lien().trim(), actif: this.actif() };
    const e = this.edition();
    this.enregistrement.set(true);
    (e ? this.service.modifier(e.id, requete) : this.service.creer(requete)).subscribe({
      next: (r) => {
        this.enregistrement.set(false);
        this.formOuvert.set(false);
        this.toast.success(t(e ? 'Tableau « {nom} » modifié' : 'Tableau « {nom} » ajouté au menu Power BI', { nom: r.nom }));
        this.charger();
      },
      error: () => this.enregistrement.set(false),
    });
  }

  basculer(r: RapportPowerBi): void {
    this.bascule.set(r.id);
    this.service.activer(r.id, !r.actif).subscribe({
      next: (maj) => {
        this.bascule.set(null);
        this.rapports.update((l) => l.map((x) => (x.id === maj.id ? maj : x)));
        this.toast.success(t(maj.actif ? 'Tableau « {nom} » affiché dans le menu' : 'Tableau « {nom} » retiré du menu', { nom: maj.nom }));
      },
      error: () => {
        this.bascule.set(null);
        // Remet l'interrupteur dans son état réel
        this.rapports.update((l) => [...l]);
      },
    });
  }

  copier(lien: string): void {
    navigator.clipboard?.writeText(lien).then(
      () => this.toast.success(t('Lien copié')),
      () => undefined,
    );
  }

  async supprimer(r: RapportPowerBi): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Supprimer le tableau Power BI'),
      message: t('Supprimer « {nom} » ? Il disparaît du menu Power BI. Pour le masquer seulement, désactivez-le.', { nom: r.nom }),
      libelleConfirmer: t('Supprimer'),
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(r.id).subscribe(() => {
      this.toast.success(t('Tableau « {nom} » supprimé', { nom: r.nom }));
      this.charger();
    });
  }
}
