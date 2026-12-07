import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RapportPowerBi, RapportPowerBiRequest } from '../models';

/**
 * Tableaux de bord Power BI (administrateur seulement).
 * menu() : tableaux actifs affichés sous « Power BI », rechargés après chaque ajout / modification / suppression.
 */
@Injectable({ providedIn: 'root' })
export class PowerBiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/powerbi`;

  readonly menu = signal<RapportPowerBi[]>([]);

  rafraichirMenu(): void {
    this.http.get<RapportPowerBi[]>(`${this.url}/menu`).subscribe({
      next: (l) => this.menu.set(l),
      error: () => this.menu.set([]),
    });
  }

  lister(): Observable<RapportPowerBi[]> {
    return this.http.get<RapportPowerBi[]>(this.url);
  }
  lire(id: number): Observable<RapportPowerBi> {
    return this.http.get<RapportPowerBi>(`${this.url}/${id}`);
  }
  creer(r: RapportPowerBiRequest): Observable<RapportPowerBi> {
    return this.http.post<RapportPowerBi>(this.url, r).pipe(tap(() => this.rafraichirMenu()));
  }
  modifier(id: number, r: RapportPowerBiRequest): Observable<RapportPowerBi> {
    return this.http.put<RapportPowerBi>(`${this.url}/${id}`, r).pipe(tap(() => this.rafraichirMenu()));
  }
  activer(id: number, actif: boolean): Observable<RapportPowerBi> {
    return this.http.patch<RapportPowerBi>(`${this.url}/${id}/actif`, { actif }).pipe(tap(() => this.rafraichirMenu()));
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.rafraichirMenu()));
  }
}
