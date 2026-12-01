import { HttpClient } from '@angular/common/http';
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

/** Gestion de la session (jeton JWT) et des droits de l'utilisateur connecté. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(this.lireSession());

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly estAdmin = computed(() => this.utilisateur()?.role === 'ADMIN');

  /**
   * Page d'accueil selon le rôle : l'administrateur arrive sur le tableau de bord,
   * l'employé (ventes, achats, fournisseurs, articles, catégories, état du stock) sur les factures d'achat.
   */
  readonly accueil = computed(() => (this.estAdmin() ? '/tableau-de-bord' : '/achats'));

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

  logout(): void {
    try {
      localStorage.removeItem(CLE_SESSION);
    } catch {
      /* stockage indisponible */
    }
    this.session.set(null);
    this.router.navigate(['/login']);
  }

  changerMotDePasse(ancienMotDePasse: string, nouveauMotDePasse: string): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/auth/mot-de-passe`, { ancienMotDePasse, nouveauMotDePasse });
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
