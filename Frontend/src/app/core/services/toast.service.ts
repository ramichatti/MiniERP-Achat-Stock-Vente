import { Injectable, signal } from '@angular/core';

export type TypeToast = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: number;
  type: TypeToast;
  message: string;
}

/** Notifications éphémères affichées en haut à droite. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private compteur = 0;
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void {
    this.afficher('success', message);
  }

  error(message: string): void {
    this.afficher('error', message, 6000);
  }

  warning(message: string): void {
    this.afficher('warning', message);
  }

  info(message: string): void {
    this.afficher('info', message);
  }

  fermer(id: number): void {
    this.toasts.update((liste) => liste.filter((t) => t.id !== id));
  }

  private afficher(type: TypeToast, message: string, duree = 4000): void {
    const id = ++this.compteur;
    this.toasts.update((liste) => [...liste.slice(-3), { id, type, message }]);
    setTimeout(() => this.fermer(id), duree);
  }
}
