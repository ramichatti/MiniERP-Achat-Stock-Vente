import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { t } from './i18n/i18n';
import { ApplicationService } from './services/application.service';

/**
 * Titre de l'onglet : « Page · Nom de l'application ».
 * Le nom vient des paramètres de l'application (modifiable par l'administrateur).
 */
@Injectable({ providedIn: 'root' })
export class TitreStrategie extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly application = inject(ApplicationService);
  private page = '';

  constructor() {
    super();
    effect(() => this.appliquer(this.application.nom()));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    // Les titres des routes sont de la forme « Produits · DarCraft » : on garde la partie « page ».
    this.page = t((this.buildTitle(snapshot) ?? '').split(' · ')[0] ?? '');
    this.appliquer(this.application.nom());
  }

  private appliquer(nom: string): void {
    this.title.setTitle(this.page ? `${this.page} · ${nom}` : nom);
  }
}
