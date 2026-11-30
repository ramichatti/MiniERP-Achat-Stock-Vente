import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApplicationService } from '../../core/services/application.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { LogoComponent } from '../../shared/logo.component';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

const TYPES_ACCEPTES = ['image/png', 'image/jpeg', 'image/gif'];
const TAILLE_MAX = 5 * 1024 * 1024;

/** Administration > Paramètres de l'application : nom, slogan et logo. */
@Component({
  selector: 'dc-parametres-application',
  imports: [TPipe, ReactiveFormsModule, FasttabComponent, FactboxComponent, LogoComponent],
  template: `
    <div class="bc-page">
      <div class="bc-head">
        <div class="bc-crumb">{{ 'Administration' | t }}</div>
        <div class="bc-title">
          <h1>{{ 'Paramètres de l’application' | t }}</h1>
          <span class="bc-subtitle">{{ 'Nom et logo affichés dans l’application, sur la page de connexion et sur les factures' | t }}</span>
        </div>
      </div>

      <div class="cmdbar">
        <button class="cmd strong" type="submit" form="form-application" [disabled]="enregistrement()"><i class="bi bi-save"></i> {{ 'Enregistrer' | t }}</button>
        <span class="cmd-sep"></span>
        <button class="cmd" (click)="choisirFichier()" [disabled]="envoi()"><i class="bi bi-image"></i> {{ 'Importer un logo' | t }}</button>
        <button class="cmd" (click)="retablirLogo()" [disabled]="!app.config().logoPersonnalise || envoi()"><i class="bi bi-arrow-counterclockwise"></i> {{ 'Logo par défaut' | t }}</button>
      </div>

      <div class="bc-body">
        <div class="bc-main">
          <form [formGroup]="form" (ngSubmit)="enregistrer()" id="form-application">
            <dc-fasttab titre="Général" [resume]="app.nom()">
              <div class="bc-fields col-1" style="max-width: 760px">
                <div class="bc-field">
                  <span class="lbl" style="flex-basis: 34%; max-width: 34%">{{ 'Nom de l’application' | t }} <span class="req">*</span></span>
                  <div class="val">
                    <input class="input" formControlName="nom" maxlength="60" [placeholder]="'ex : DarCraft' | t" />
                    @if (form.controls.nom.touched && form.controls.nom.invalid) { <div class="field-error">{{ 'Le nom est obligatoire' | t }}</div> }
                  </div>
                </div>
                <div class="bc-field">
                  <span class="lbl" style="flex-basis: 34%; max-width: 34%">{{ 'Slogan' | t }}</span>
                  <div class="val"><input class="input" formControlName="slogan" maxlength="150" [placeholder]="'ex : L’artisanat, au cœur de votre maison' | t" /></div>
                </div>
              </div>
              <button class="btn btn-primary mt-3" type="submit" [disabled]="enregistrement()">{{ 'Enregistrer' | t }}</button>
            </dc-fasttab>
          </form>

          <dc-fasttab titre="Logo" [resume]="(app.config().logoPersonnalise ? 'Logo personnalisé' : 'Logo par défaut') | t">
            <div class="logo-zone">
              <div class="apercu-logo"><dc-logo [taille]="128" /></div>
              <div>
                <div class="fw-600">{{ (app.config().logoPersonnalise ? 'Logo personnalisé' : 'Logo par défaut (DarCraft)') | t }}</div>
                <p class="text-muted small" style="margin: 4px 0 12px">
                  {{ 'Formats acceptés : PNG, JPEG ou GIF (5 Mo maximum). L’image est redimensionnée automatiquement ; un PNG à fond transparent donne le meilleur rendu.' | t }}
                </p>
                <div class="flex gap-2 flex-wrap">
                  <button class="btn btn-primary" type="button" (click)="choisirFichier()" [disabled]="envoi()">
                    <i class="bi bi-upload"></i> {{ (envoi() ? 'Envoi…' : 'Importer un logo') | t }}
                  </button>
                  @if (app.config().logoPersonnalise) {
                    <button class="btn" type="button" (click)="retablirLogo()" [disabled]="envoi()">{{ 'Rétablir le logo par défaut' | t }}</button>
                  }
                </div>
              </div>
            </div>
            <input #fichier type="file" accept="image/png,image/jpeg,image/gif" hidden (change)="envoyer($event)" />
          </dc-fasttab>
        </div>

        <aside class="factbox-pane">
          <dc-factbox titre="Aperçu de la barre d’application">
            <div class="apercu-barre">
              <i class="bi bi-grid-3x3-gap-fill"></i>
              <dc-logo [taille]="30" />
              <span class="fw-600">{{ form.controls.nom.value || app.nom() }}</span>
              <span class="sep"></span>
              <span class="produit">{{ 'ERP Artisanat' | t }}</span>
            </div>
          </dc-factbox>
          <dc-factbox titre="Où sont utilisés ces paramètres ?">
            <ul class="small text-muted" style="margin: 4px 0; padding-left: 18px; line-height: 1.7">
              <li>{{ 'Barre d’application et barre de navigation' | t }}</li>
              <li>{{ 'Page de connexion et titre de l’onglet' | t }}</li>
              <li>{{ 'Icône de l’onglet du navigateur' | t }}</li>
              <li>{{ 'En-tête des factures et bons de commande imprimés' | t }}</li>
            </ul>
          </dc-factbox>
        </aside>
      </div>
    </div>
  `,
  styles: `
    .logo-zone { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; padding-top: 4px; }
    .apercu-logo {
      display: grid; place-items: center; width: 168px; height: 168px;
      border: 1px dashed var(--bc-border); background:
        repeating-conic-gradient(#f3f2f1 0 25%, #fff 0 50%) 0 0 / 16px 16px;
    }
    .apercu-barre {
      display: flex; align-items: center; gap: 10px; margin: 8px 0; padding: 0 12px; height: 48px;
      background: var(--bc-appbar); color: #fff; font-size: 14px; overflow: hidden; white-space: nowrap;
    }
    .apercu-barre .sep { width: 1px; height: 16px; background: #605e5c; }
    .apercu-barre .produit { color: #e1dfdd; }
  `,
})
export class ApplicationComponent {
  readonly app = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly champFichier = viewChild.required<ElementRef<HTMLInputElement>>('fichier');

  readonly enregistrement = signal(false);
  readonly envoi = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    nom: [this.app.config().nom, [Validators.required, Validators.maxLength(60)]],
    slogan: [this.app.config().slogan ?? '', Validators.maxLength(150)],
  });

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nom, slogan } = this.form.getRawValue();
    this.enregistrement.set(true);
    this.app.modifier(nom.trim(), slogan.trim() || null).subscribe({
      next: (c) => {
        this.toast.success(t('Paramètres enregistrés : l’application s’appelle maintenant « {nom} »', { nom: c.nom }));
        this.enregistrement.set(false);
      },
      error: () => this.enregistrement.set(false),
    });
  }

  choisirFichier(): void {
    this.champFichier().nativeElement.click();
  }

  envoyer(event: Event): void {
    const champ = event.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    if (!TYPES_ACCEPTES.includes(fichier.type)) {
      this.toast.warning(t('Format non pris en charge : choisissez une image PNG, JPEG ou GIF'));
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      this.toast.warning(t('Fichier trop volumineux (5 Mo maximum)'));
      return;
    }
    this.envoi.set(true);
    this.app.envoyerLogo(fichier).subscribe({
      next: () => {
        this.toast.success(t('Nouveau logo enregistré'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }

  async retablirLogo(): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Logo par défaut'),
      message: t('Voulez-vous supprimer le logo personnalisé et revenir au logo DarCraft par défaut ?'),
      libelleConfirmer: t('Oui'),
    });
    if (!ok) return;
    this.envoi.set(true);
    this.app.supprimerLogo().subscribe({
      next: () => {
        this.toast.success(t('Logo par défaut rétabli'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }
}
