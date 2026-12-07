import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CompteursReclamations, Page, Reclamation, ReclamationRequest, StatutReclamation } from '../models';

/** Réclamations : l'employé crée et suit les siennes, l'administrateur les traite. */
@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/reclamations`;

  /** Compteurs (badge du menu, onglets) ; mis à jour après chaque action. */
  readonly compteurs = signal<CompteursReclamations | null>(null);

  rechercher(statut: StatutReclamation | null, q: string): Observable<Page<Reclamation>> {
    let params = new HttpParams().set('size', 100);
    if (statut) params = params.set('statut', statut);
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<Page<Reclamation>>(this.url, { params });
  }

  rafraichirCompteurs(): void {
    this.http.get<CompteursReclamations>(`${this.url}/compteurs`).subscribe({
      next: (c) => this.compteurs.set(c),
      error: () => this.compteurs.set(null),
    });
  }

  creer(r: ReclamationRequest): Observable<Reclamation> {
    return this.http.post<Reclamation>(this.url, r).pipe(tap(() => this.rafraichirCompteurs()));
  }

  prendre(id: number): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.url}/${id}/prendre`, {}).pipe(tap(() => this.rafraichirCompteurs()));
  }

  resoudre(id: number, reponse: string): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.url}/${id}/resoudre`, { reponse }).pipe(tap(() => this.rafraichirCompteurs()));
  }

  rejeter(id: number, reponse: string): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.url}/${id}/rejeter`, { reponse }).pipe(tap(() => this.rafraichirCompteurs()));
  }

  rouvrir(id: number): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.url}/${id}/rouvrir`, {}).pipe(tap(() => this.rafraichirCompteurs()));
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.rafraichirCompteurs()));
  }
}
