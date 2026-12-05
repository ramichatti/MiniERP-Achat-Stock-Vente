import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, firstValueFrom, Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApplicationConfig, ApplicationRequest } from '../models';
import { DEVISE_PAR_DEFAUT, definirDevise, trouverDevise } from '../devise';
import { COULEUR_PAR_DEFAUT, appliquerCouleur, normaliserCouleur } from '../couleur';

const DEFAUT: ApplicationConfig = {
  nom: 'Entreprise Name',
  slogan: 'L’artisanat, au cœur de votre maison',
  logoPersonnalise: false,
  version: 0,
  devise: DEVISE_PAR_DEFAUT,
  couleur: COULEUR_PAR_DEFAUT,
};

/**
 * Identité de l'application (nom, description, logo, devise, couleur) modifiable par l'administrateur.
 * Chargée au démarrage (lecture publique) et partagée par toute l'interface.
 */
@Injectable({ providedIn: 'root' })
export class ApplicationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/application`;

  readonly config = signal<ApplicationConfig>(DEFAUT);
  readonly nom = computed(() => this.config().nom);
  /** Devise d'affichage des montants (TND par défaut). */
  readonly devise = computed(() => trouverDevise(this.config().devise));
  /** Couleur principale de l'interface (sarcelle par défaut). */
  readonly couleur = computed(() => normaliserCouleur(this.config().couleur));

  /** Logo grand format (page de connexion, impression). */
  readonly logo = computed(() => this.urlLogo('logo.png'));
  /** Logo léger (barre d'application). */
  readonly logoPetit = computed(() => this.urlLogo('logo-128.png'));

  /** Chargement initial : en cas d'erreur (backend arrêté), on garde les valeurs par défaut. */
  charger(): Promise<void> {
    return firstValueFrom(
      this.http.get<ApplicationConfig>(this.url).pipe(
        tap((c) => this.appliquer(c)),
        catchError(() => of(null)),
      ),
    ).then(() => undefined);
  }

  modifier(requete: ApplicationRequest): Observable<ApplicationConfig> {
    return this.http.put<ApplicationConfig>(this.url, requete).pipe(tap((c) => this.appliquer(c)));
  }

  envoyerLogo(fichier: File): Observable<ApplicationConfig> {
    const donnees = new FormData();
    donnees.append('fichier', fichier);
    return this.http.post<ApplicationConfig>(`${this.url}/logo`, donnees).pipe(tap((c) => this.appliquer(c)));
  }

  supprimerLogo(): Observable<ApplicationConfig> {
    return this.http.delete<ApplicationConfig>(`${this.url}/logo`).pipe(tap((c) => this.appliquer(c)));
  }

  private urlLogo(parDefaut: string): string {
    const c = this.config();
    return c.logoPersonnalise ? `${this.url}/logo?v=${c.version}` : parDefaut;
  }

  private appliquer(c: ApplicationConfig): void {
    this.config.set(c);
    definirDevise(c.devise);
    // Couleur principale : variables CSS de toute l'interface (sans rechargement)
    appliquerCouleur(c.couleur);
    // Favicon de l'onglet = logo de l'application
    const icone = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icone) {
      icone.type = 'image/png';
      icone.href = c.logoPersonnalise ? this.urlLogo('favicon.png') : 'favicon.png';
    }
  }
}
