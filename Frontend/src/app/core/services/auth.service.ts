import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, Utilisateur } from '../models';

interface Session {
  token: string;
  expiresAt: string;
  utilisateur: Utilisateur;
}

const CLE_SESSION = 'darcraft.session';
/** Confirmation du mot de passe de l'administrateur (ConfirmationAdminService), oubliée à la déconnexion. */
export const CLE_CONFIRMATION = 'darcraft.confirmation-admin';

/** Gestion de la session (jeton JWT) et des droits de l'utilisateur connecté. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(this.lireSession());

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly estAdmin = computed(() => this.utilisateur()?.role === 'ADMIN');

  /** Page d'accueil, la même pour l'administrateur et l'employé (actions rapides selon le rôle). */
  readonly accueil = computed(() => '/accueil');

  get token(): string | null {
    return this.session()?.token ?? null;
  }

  estConnecte(): boolean {
    const s = this.session();
    return !!s && new Date(s.expiresAt).getTime() > Date.now();
  }

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, password })
      .pipe(tap((r) => this.enregistrer({ token: r.token, expiresAt: r.expiresAt, utilisateur: r.utilisateur })));
  }

  /** Session ouverte par une autre méthode de connexion (Face ID). */
  ouvrirSession(r: LoginResponse): void {
    this.enregistrer({ token: r.token, expiresAt: r.expiresAt, utilisateur: r.utilisateur });
  }

  logout(): void {
    try {
      localStorage.removeItem(CLE_SESSION);
      sessionStorage.removeItem(CLE_CONFIRMATION);
    } catch {
      /* stockage indisponible */
    }
    this.session.set(null);
    this.router.navigate(['/login']);
  }

  /** Mot de passe oublié, étape 1 : le backend envoie un code à 6 chiffres à cet email. */
  /** Envoie le code et renvoie l'adresse e-mail du compte (partiellement masquée). */
  motDePasseOublie(identifiant: string, context?: HttpContext): Observable<{ email: string }> {
    return this.http.post<{ email: string }>(`${environment.apiUrl}/auth/mot-de-passe-oublie`, { identifiant }, { context });
  }

  /** Étape 2 : vérifie le code reçu par email. */
  verifierCode(identifiant: string, code: string, context?: HttpContext): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/auth/verifier-code`, { identifiant, code }, { context });
  }

  /** Étape 3 : nouveau mot de passe (avec l'email et le code). */
  reinitialiserMotDePasse(identifiant: string, code: string, nouveauMotDePasse: string, context?: HttpContext): Observable<void> {
    return this.http.post<void>(
      `${environment.apiUrl}/auth/reinitialiser-mot-de-passe`,
      { identifiant, code, nouveauMotDePasse },
      { context },
    );
  }

  changerMotDePasse(ancienMotDePasse: string, nouveauMotDePasse: string): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/auth/mot-de-passe`, { ancienMotDePasse, nouveauMotDePasse });
  }

  /** Remplace l'utilisateur de la session (ex. après un changement de photo). */
  mettreAJour(u: Utilisateur): void {
    const s = this.session();
    if (s) this.enregistrer({ ...s, utilisateur: u });
  }

  rafraichirProfil(): void {
    this.http.get<Utilisateur>(`${environment.apiUrl}/auth/me`).subscribe((u) => {
      const s = this.session();
      if (s) this.enregistrer({ ...s, utilisateur: u });
    });
  }

  private enregistrer(session: Session): void {
    this.session.set(session);
    try {
      localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    } catch {
      /* stockage indisponible : la session reste en mémoire */
    }
  }

  private lireSession(): Session | null {
    try {
      const brut = localStorage.getItem(CLE_SESSION);
      return brut ? (JSON.parse(brut) as Session) : null;
    } catch {
      return null;
    }
  }
}
