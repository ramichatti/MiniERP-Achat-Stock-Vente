import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Utilisateur } from '../models';
import { AuthService } from './auth.service';

/**
 * Photos de profil. Elles sont lues avec le jeton (HttpClient) puis gardées en mémoire
 * sous forme d'URL locale (blob:) : une seule requête par photo et par version.
 */
@Injectable({ providedIn: 'root' })
export class PhotoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/photos`;
  private readonly cache = new Map<string, Observable<string>>();

  /** URL locale de la photo d'un utilisateur (version = photoVersion). */
  photo(utilisateurId: number, version: number): Observable<string> {
    const cle = `${utilisateurId}:${version}`;
    let photo = this.cache.get(cle);
    if (!photo) {
      photo = this.http
        .get(`${this.url}/${utilisateurId}`, { params: { v: version }, responseType: 'blob' })
        .pipe(map((b) => URL.createObjectURL(b)), shareReplay(1));
      this.cache.set(cle, photo);
    }
    return photo;
  }

  /** Envoie la nouvelle photo de l'utilisateur connecté. */
  changer(image: Blob): Observable<Utilisateur> {
    const data = new FormData();
    data.append('fichier', image, 'photo.jpg');
    return this.http.post<Utilisateur>(`${this.url}/moi`, data).pipe(tap((u) => this.auth.mettreAJour(u)));
  }

  /** Retire la photo : l'avatar par défaut revient. */
  supprimer(): Observable<Utilisateur> {
    return this.http.delete<Utilisateur>(`${this.url}/moi`).pipe(tap((u) => this.auth.mettreAJour(u)));
  }
}
