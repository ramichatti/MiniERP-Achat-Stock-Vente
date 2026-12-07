import { HttpClient, HttpContext } from '@angular/common/http';
import { CodeModule, appliquerModules, moduleDuLien } from '../modules';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, firstValueFrom, Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AlertesAdmin, ApplicationConfig, ApplicationRequest, EmailEnvoi } from '../models';
import { DEVISE_PAR_DEFAUT, definirDevise, trouverDevise } from '../devise';
import { NAVIGATION } from '../navigation';
import { COULEUR_PAR_DEFAUT, appliquerCouleur, normaliserCouleur } from '../couleur';
import { DESIGN_PAR_DEFAUT, ICONES_PAR_DEFAUT, POLICE_PAR_DEFAUT, appliquerDesign, appliquerIcones, appliquerPolice } from '../apparence';

const DEFAUT: ApplicationConfig = {
  nom: 'Entreprise Name',
  slogan: 'L’artisanat, au cœur de votre maison',
  logoPersonnalise: false,
  version: 0,
  devise: DEVISE_PAR_DEFAUT,
  couleur: COULEUR_PAR_DEFAUT,
  navigation: 'GAUCHE',
  police: POLICE_PAR_DEFAUT,
  icones: ICONES_PAR_DEFAUT,
  design: DESIGN_PAR_DEFAUT,
  modulesInactifs: [],
};

/**
 * Identité de l'application (nom, description, logo, devise, couleur, navigation) modifiable par l'administrateur.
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
  /** Couleur principale de l'interface (bleu #0f6cbd par défaut). */
  readonly couleur = computed(() => normaliserCouleur(this.config().couleur));
  /** Menus dans une barre latérale à gauche (par défaut), sinon barre en haut. */
  /** Position des menus de l'utilisateur (menu du profil) ; à défaut, celle de l'application. */
  readonly navigation = computed(() => NAVIGATION() ?? this.config().navigation ?? 'GAUCHE');
  readonly navigationLaterale = computed(() => this.navigation() === 'GAUCHE');

  /** Modules désactivés par l'administrateur. */
  readonly modulesInactifs = computed(() => this.config().modulesInactifs ?? []);

  moduleActif(module: CodeModule): boolean {
    return !this.modulesInactifs().includes(module);
  }

  /** Page disponible (son module, s'il en a un, est actif). */
  lienActif(lien: string): boolean {
    const m = moduleDuLien(lien);
    return !m || this.moduleActif(m);
  }

  /** Active ou désactive les modules (l'API exige la confirmation du mot de passe administrateur). */
  changerModules(modulesInactifs: string[]): Observable<ApplicationConfig> {
    return this.http.put<ApplicationConfig>(`${this.url}/modules`, { modulesInactifs }).pipe(tap((c) => this.appliquer(c)));
  }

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

  /** Compte d'envoi des emails (administrateur) : le mot de passe n'est jamais renvoyé. */
  email(): Observable<EmailEnvoi> {
    return this.http.get<EmailEnvoi>(`${this.url}/email`);
  }
  /** Nouveau compte d'envoi ; motDePasse vide = garder l'actuel. */
  modifierEmail(adresse: string, motDePasse: string): Observable<EmailEnvoi> {
    return this.http.put<EmailEnvoi>(`${this.url}/email`, { adresse, motDePasse });
  }
  /** Mot de passe d'application enregistré (l'API exige la confirmation du mot de passe administrateur). */
  motDePasseEmail(): Observable<{ motDePasse: string }> {
    return this.http.get<{ motDePasse: string }>(`${this.url}/email/mot-de-passe`);
  }

  /** Alertes par email à l'administrateur. */
  alertes(): Observable<AlertesAdmin> {
    return this.http.get<AlertesAdmin>(`${this.url}/alertes`);
  }
  modifierAlertes(destinataires: string, casse: boolean, aCommander: boolean): Observable<AlertesAdmin> {
    return this.http.put<AlertesAdmin>(`${this.url}/alertes`, { destinataires, casse, aCommander });
  }
  /** Envoie maintenant la liste « À commander » aux destinataires des alertes. */
  envoyerACommander(): Observable<void> {
    return this.http.post<void>(`${this.url}/alertes/a-commander`, {});
  }

  /** Envoie un email de test à l'adresse d'envoi. */
  testerEmail(context?: HttpContext): Observable<void> {
    return this.http.post<void>(`${this.url}/email/test`, {}, { context });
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
    // Police du texte et style des icônes (contour / plein)
    appliquerPolice(c.police);
    appliquerIcones(c.icones);
    appliquerDesign(c.design);
    appliquerModules(c.modulesInactifs);
    // Favicon de l'onglet = logo de l'application
    const icone = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icone) {
      icone.type = 'image/png';
      icone.href = c.logoPersonnalise ? this.urlLogo('favicon.png') : 'favicon.png';
    }
  }
}
