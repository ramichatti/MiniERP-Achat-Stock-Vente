import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models';
import { AuthService } from './auth.service';

type FaceApi = typeof import('@vladmandic/face-api');

/** Visage enregistré de l'utilisateur connecté. */
export interface EtatVisage {
  configure: boolean;
  prises: number;
  date: string | null;
}

/** Une analyse d'image de la caméra. */
export interface AnalyseVisage {
  /** Signature du visage (128 nombres), comparée par le serveur. */
  signature: number[];
  /** Direction de la tête (degrés, 0 = droite, 90 = bas) et inclinaison (0 = de face). */
  angle: number;
  inclinaison: number;
  /** Ouverture moyenne des yeux (clignement en dessous de 0,2 environ). */
  yeux: number;
  /** Cadre du visage, en fraction de l'image (centrage). */
  cadre: { x: number; y: number; largeur: number; hauteur: number };
}

/**
 * Face ID par caméra (bibliothèque face-api chargée seulement à l'ouverture de la caméra) :
 * détection du visage, repères (yeux, nez) et signature de 128 nombres, tout dans le navigateur.
 */
@Injectable({ providedIn: 'root' })
export class VisageService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/auth/visage`;
  private api: Promise<FaceApi> | null = null;

  /** Face ID configuré pour l'utilisateur connecté (badge « vérifié » de la barre du haut) ; null = inconnu. */
  readonly configure = signal<boolean | null>(null);
  /** Comptes avec Face ID (sceau « vérifié » des listes de l'administrateur). */
  readonly idsVerifies = signal<ReadonlySet<number>>(new Set());

  /** Recharge les comptes avec Face ID (administrateur ; ignoré si le module est désactivé). */
  chargerVerifies(): void {
    this.http.get<number[]>(`${this.url}/utilisateurs`).subscribe({
      next: (ids) => this.idsVerifies.set(new Set(ids)),
      error: () => this.idsVerifies.set(new Set()),
    });
  }

  /** Garde la liste à jour quand l'utilisateur connecté configure ou désactive son Face ID. */
  private majVerifie(actif: boolean): void {
    const moi = this.auth.utilisateur()?.id;
    if (!moi) return;
    const ids = new Set(this.idsVerifies());
    if (actif) ids.add(moi);
    else ids.delete(moi);
    this.idsVerifies.set(ids);
  }

  etat(): Observable<EtatVisage> {
    return this.http.get<EtatVisage>(this.url).pipe(tap((e) => this.configure.set(e.configure)));
  }

  enregistrer(signatures: number[][]): Observable<EtatVisage> {
    return this.http.put<EtatVisage>(this.url, { signatures }).pipe(
      tap((e) => {
        this.configure.set(e.configure);
        this.majVerifie(e.configure);
      }),
    );
  }

  supprimer(): Observable<void> {
    return this.http.delete<void>(this.url).pipe(
      tap(() => {
        this.configure.set(false);
        this.majVerifie(false);
      }),
    );
  }

  /** Connexion : signatures de plusieurs images (moyennées par le serveur). */
  connecter(signatures: number[][]): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/connexion`, { signatures }).pipe(tap((r) => this.auth.ouvrirSession(r)));
  }

  private prechauffage: Promise<void> | null = null;

  /**
   * Charge les modèles et lance un premier calcul à vide : le navigateur prépare le processeur
   * graphique à l'avance, la première image de la caméra est alors analysée tout de suite.
   */
  prechauffer(): Promise<void> {
    this.prechauffage ??= (async () => {
      const faceapi = await this.charger();
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 160;
      await faceapi.detectSingleFace(c, new faceapi.TinyFaceDetectorOptions({ inputSize: 256, scoreThreshold: 0.3 }));
      await faceapi.detectFaceLandmarks(c);
      await faceapi.computeFaceDescriptor(c);
    })().catch(() => {
      this.prechauffage = null;
    });
    return this.prechauffage;
  }

  /** Charge la bibliothèque et les modèles (une seule fois). */
  charger(): Promise<FaceApi> {
    this.api ??= (async () => {
      const faceapi = await import('@vladmandic/face-api');
      // tfjs inclus dans face-api (fonctions absentes des types publiés)
      const tf = faceapi.tf as unknown as { setBackend(nom: string): Promise<boolean>; ready(): Promise<void> };
      try {
        await tf.setBackend('webgl');
      } catch {
        /* processeur graphique indisponible : calcul sur le processeur */
      }
      await tf.ready();
      const dossier = 'modeles-visage';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(dossier),
        faceapi.nets.ssdMobilenetv1.loadFromUri(dossier),
        faceapi.nets.faceLandmark68Net.loadFromUri(dossier),
        faceapi.nets.faceRecognitionNet.loadFromUri(dossier),
      ]);
      return faceapi;
    })().catch((e) => {
      this.api = null;
      throw e;
    });
    return this.api;
  }

  /** Luminosité moyenne de l'image (0 = noir, 255 = blanc), pour conseiller plus de lumière. */
  luminosite(video: HTMLVideoElement): number {
    const c = (this.toile ??= document.createElement('canvas'));
    c.width = 32;
    c.height = 24;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx || !video.videoWidth) return 128;
    ctx.drawImage(video, 0, 0, 32, 24);
    const d = ctx.getImageData(0, 0, 32, 24).data;
    let somme = 0;
    for (let i = 0; i < d.length; i += 4) somme += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return somme / (d.length / 4);
  }

  private toile: HTMLCanvasElement | undefined;
  /** Échecs consécutifs du détecteur rapide (au-delà de 2, le détecteur précis prend le relais). */
  private echecsRapide = 0;

  /**
   * Analyse l'image courante de la vidéo ; null si aucun visage.
   * Détecteur rapide d'abord, puis détecteur précis (SSD) si le premier ne trouve rien
   * (webcam de PC peu lumineuse, visage petit ou de biais).
   */
  async analyser(video: HTMLVideoElement): Promise<AnalyseVisage | null> {
    const faceapi = await this.charger();
    if (!video.videoWidth || video.readyState < 2) return null;
    const rapide = () =>
      faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 256, scoreThreshold: 0.3 })).withFaceLandmarks().withFaceDescriptor();
    const precis = () =>
      faceapi.detectSingleFace(video, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3, maxResults: 1 })).withFaceLandmarks().withFaceDescriptor();
    // Détecteur rapide en premier ; après 2 échecs, le précis prend le relais tant qu'il trouve le visage
    const avecPrecis = this.echecsRapide >= 2;
    const r = avecPrecis ? await precis() : await rapide();
    if (avecPrecis) {
      if (!r) this.echecsRapide = 0; // le précis échoue aussi : retour au rapide
    } else {
      this.echecsRapide = r ? 0 : this.echecsRapide + 1;
    }
    if (!r) return null;
    const p = r.landmarks.positions;
    const centre = (i: number, j: number) => {
      const pts = p.slice(i, j + 1);
      return { x: pts.reduce((s, q) => s + q.x, 0) / pts.length, y: pts.reduce((s, q) => s + q.y, 0) / pts.length };
    };
    const oeilG = centre(36, 41);
    const oeilD = centre(42, 47);
    const yeuxMilieu = { x: (oeilG.x + oeilD.x) / 2, y: (oeilG.y + oeilD.y) / 2 };
    const ecart = Math.hypot(oeilD.x - oeilG.x, oeilD.y - oeilG.y) || 1;
    const nez = p[30];
    // Position du nez par rapport au milieu des yeux : de face, il est environ 0,7 écart plus bas
    const dx = -(nez.x - yeuxMilieu.x) / ecart; // image en miroir : la droite de l'écran = la droite de l'utilisateur
    const dy = (nez.y - yeuxMilieu.y) / ecart - 0.7;
    const ouverture = (a: number) => {
      const d = (i: number, j: number) => Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y);
      return (d(a + 1, a + 5) + d(a + 2, a + 4)) / (2 * d(a, a + 3));
    };
    const b = r.detection.box;
    const W = video.videoWidth || 1;
    const H = video.videoHeight || 1;
    return {
      signature: Array.from(r.descriptor),
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      inclinaison: Math.hypot(dx, dy),
      yeux: (ouverture(36) + ouverture(42)) / 2,
      cadre: { x: b.x / W, y: b.y / H, largeur: b.width / W, hauteur: b.height / H },
    };
  }
}
