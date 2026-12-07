import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models';
import { AuthService } from './auth.service';

/** Appareil enregistré pour la connexion par Face ID. */
export interface AppareilFaceId {
  id: number;
  nom: string;
  creeLe: string;
  derniereUtilisation: string | null;
}

interface OptionsInscription {
  challenge: string;
  rp: { id: string; name: string };
  user: { id: string; name: string; displayName: string };
  pubKeyCredParams: PublicKeyCredentialParameters[];
  timeout: number;
  attestation: AttestationConveyancePreference;
  authenticatorSelection: AuthenticatorSelectionCriteria;
  excludeCredentials: { type: 'public-key'; id: string }[];
}

interface OptionsConnexion {
  requete: string;
  challenge: string;
  rpId: string;
  timeout: number;
  userVerification: UserVerificationRequirement;
}

/** base64url ⇄ octets (format des échanges WebAuthn). */
function versB64(octets: ArrayBuffer): string {
  let s = '';
  for (const o of new Uint8Array(octets)) s += String.fromCharCode(o);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function depuisB64(texte: string): ArrayBuffer {
  const b = atob(texte.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((texte.length + 3) % 4));
  const octets = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) octets[i] = b.charCodeAt(i);
  return octets.buffer;
}

/**
 * Connexion par Face ID / Windows Hello / empreinte (passkeys WebAuthn) : le visage ou l'empreinte
 * restent sur l'appareil ; le serveur ne garde qu'une clé publique par appareil enregistré.
 */
@Injectable({ providedIn: 'root' })
export class PasskeyService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/auth/passkeys`;

  /** Le navigateur gère les passkeys. */
  get supporte(): boolean {
    return typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials;
  }

  /** L'appareil a un capteur intégré (Face ID, Windows Hello, empreinte). */
  async capteurDisponible(): Promise<boolean> {
    if (!this.supporte) return false;
    try {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      return false;
    }
  }

  appareils(): Observable<AppareilFaceId[]> {
    return this.http.get<AppareilFaceId[]>(this.url);
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** Enregistre cet appareil : le navigateur demande Face ID / Windows Hello. */
  async activer(nom: string): Promise<AppareilFaceId> {
    const o = await firstValueFrom(this.http.post<OptionsInscription>(`${this.url}/inscription/options`, {}));
    const cle = (await navigator.credentials.create({
      publicKey: {
        challenge: depuisB64(o.challenge),
        rp: o.rp,
        user: { ...o.user, id: depuisB64(o.user.id) },
        pubKeyCredParams: o.pubKeyCredParams,
        timeout: o.timeout,
        attestation: o.attestation,
        authenticatorSelection: o.authenticatorSelection,
        excludeCredentials: o.excludeCredentials.map((c) => ({ type: c.type, id: depuisB64(c.id) })),
      },
    })) as PublicKeyCredential | null;
    if (!cle) throw new DOMException('Annulé', 'NotAllowedError');
    const r = cle.response as AuthenticatorAttestationResponse;
    const reponse = {
      id: cle.id,
      rawId: versB64(cle.rawId),
      type: cle.type,
      authenticatorAttachment: cle.authenticatorAttachment,
      response: {
        clientDataJSON: versB64(r.clientDataJSON),
        attestationObject: versB64(r.attestationObject),
        transports: r.getTransports?.() ?? [],
      },
      clientExtensionResults: cle.getClientExtensionResults(),
    };
    return firstValueFrom(this.http.post<AppareilFaceId>(`${this.url}/inscription`, { nom, reponse: JSON.stringify(reponse) }));
  }

  /** Connexion : le navigateur propose les comptes enregistrés sur cet appareil, puis demande Face ID. */
  async connecter(): Promise<LoginResponse> {
    const o = await firstValueFrom(this.http.post<OptionsConnexion>(`${this.url}/connexion/options`, {}));
    const cle = (await navigator.credentials.get({
      publicKey: {
        challenge: depuisB64(o.challenge),
        rpId: o.rpId,
        timeout: o.timeout,
        userVerification: o.userVerification,
        allowCredentials: [],
      },
    })) as PublicKeyCredential | null;
    if (!cle) throw new DOMException('Annulé', 'NotAllowedError');
    const r = cle.response as AuthenticatorAssertionResponse;
    const reponse = {
      id: cle.id,
      rawId: versB64(cle.rawId),
      type: cle.type,
      authenticatorAttachment: cle.authenticatorAttachment,
      response: {
        clientDataJSON: versB64(r.clientDataJSON),
        authenticatorData: versB64(r.authenticatorData),
        signature: versB64(r.signature),
        userHandle: r.userHandle ? versB64(r.userHandle) : null,
      },
      clientExtensionResults: cle.getClientExtensionResults(),
    };
    return firstValueFrom(
      this.http
        .post<LoginResponse>(`${this.url}/connexion`, { requete: o.requete, reponse: JSON.stringify(reponse) })
        .pipe(tap((l) => this.auth.ouvrirSession(l))),
    );
  }

  /** Nom proposé pour cet appareil (modifiable). */
  nomAppareil(): string {
    const ua = navigator.userAgent;
    const appareil = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
      : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC Windows' : 'Appareil';
    const navigateur = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
    return navigateur ? `${appareil} · ${navigateur}` : appareil;
  }
}
