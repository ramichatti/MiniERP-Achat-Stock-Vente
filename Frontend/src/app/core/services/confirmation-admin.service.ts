import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SANS_NOTIFICATION } from '../auth.interceptor';
import { AuthService, CLE_CONFIRMATION } from './auth.service';

/** En-tête qui porte le jeton de confirmation vers l'API. */
export const ENTETE_CONFIRMATION = 'X-Confirmation-Admin';
/** Code d'erreur de l'API quand le mot de passe doit être confirmé (HTTP 403). */
export const CONFIRMATION_REQUISE = 'CONFIRMATION_REQUISE';

/** Raison de la fenêtre de confirmation (change le titre et le texte). */
export type MotifConfirmation = 'acces' | 'mdp-app';

interface Confirmation {
  jeton: string;
  expiration: string;
  /** Administrateur qui a confirmé (un autre compte ne réutilise pas la confirmation). */
  uid: number;
}

/**
 * Confirmation du mot de passe de l'administrateur avant les pages Utilisateurs et
 * Paramètres de l'application.
 *
 * Le mot de passe vérifié par l'API donne un jeton de courte durée (15 minutes), gardé pour
 * cet onglet seulement (sessionStorage) et oublié à la déconnexion. Une seule fenêtre de
 * confirmation à la fois : les demandes simultanées attendent la même réponse.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmationAdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Fenêtre de confirmation affichée. */
  readonly ouverte = signal(false);
  /** Raison de la demande : accès à une page réservée, ou affichage du mot de passe d'application. */
  readonly motif = signal<MotifConfirmation>('acces');
  private attente: Promise<boolean> | null = null;
  private resoudre: ((confirme: boolean) => void) | null = null;

  /** Jeton encore valable pour l'administrateur connecté (30 s de marge avant expiration). */
  jeton(): string | null {
    const c = lire();
    const moi = this.auth.utilisateur();
    if (!c || !moi || c.uid !== moi.id || new Date(c.expiration).getTime() - 30_000 <= Date.now()) {
      return null;
    }
    return c.jeton;
  }

  /** Ouvre la fenêtre (ou rejoint celle déjà ouverte) : vrai une fois le mot de passe confirmé, faux si annulé. */
  demander(motif: MotifConfirmation = 'acces'): Promise<boolean> {
    if (!this.attente) {
      this.motif.set(motif);
      this.attente = new Promise<boolean>((resolve) => (this.resoudre = resolve));
      this.ouverte.set(true);
    }
    return this.attente;
  }

  /** Vérifie le mot de passe ; l'erreur (mot de passe incorrect, trop d'essais) est affichée dans la fenêtre. */
  confirmer(motDePasse: string): Observable<void> {
    return this.http
      .post<{ jeton: string; expiration: string }>(
        `${environment.apiUrl}/auth/confirmation`,
        { motDePasse },
        { context: new HttpContext().set(SANS_NOTIFICATION, true) },
      )
      .pipe(
        tap((r) => {
          const moi = this.auth.utilisateur();
          if (moi) ecrire({ jeton: r.jeton, expiration: r.expiration, uid: moi.id });
          this.terminer(true);
        }),
        map(() => undefined),
      );
  }

  /** Même confirmation, par Face ID : le serveur compare avec le visage enregistré de l'administrateur. */
  confirmerParVisage(signatures: number[][]): Observable<void> {
    return this.http
      .post<{ jeton: string; expiration: string }>(
        `${environment.apiUrl}/auth/visage/confirmation`,
        { signatures },
        { context: new HttpContext().set(SANS_NOTIFICATION, true) },
      )
      .pipe(
        tap((r) => {
          const moi = this.auth.utilisateur();
          if (moi) ecrire({ jeton: r.jeton, expiration: r.expiration, uid: moi.id });
          this.terminer(true);
        }),
        map(() => undefined),
      );
  }

  annuler(): void {
    this.terminer(false);
  }

  private terminer(confirme: boolean): void {
    const resoudre = this.resoudre;
    this.attente = null;
    this.resoudre = null;
    this.ouverte.set(false);
    resoudre?.(confirme);
  }
}

function lire(): Confirmation | null {
  try {
    const brut = sessionStorage.getItem(CLE_CONFIRMATION);
    return brut ? (JSON.parse(brut) as Confirmation) : null;
  } catch {
    return null;
  }
}

function ecrire(c: Confirmation): void {
  try {
    sessionStorage.setItem(CLE_CONFIRMATION, JSON.stringify(c));
  } catch {
    /* stockage indisponible : le mot de passe sera redemandé */
  }
}
