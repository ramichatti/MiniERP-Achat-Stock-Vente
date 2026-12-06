import { Injectable, signal } from '@angular/core';

export interface DemandeConfirmation {
  titre: string;
  message: string;
  libelleConfirmer?: string;
  danger?: boolean;
  resoudre: (ok: boolean) => void;
}

/** Boîte de dialogue de confirmation (remplace window.confirm). */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly demande = signal<DemandeConfirmation | null>(null);

  confirmer(options: Omit<DemandeConfirmation, 'resoudre'>): Promise<boolean> {
    return new Promise((resolve) => {
      this.demande.set({ ...options, resoudre: resolve });
    });
  }

  repondre(ok: boolean): void {
    const d = this.demande();
    this.demande.set(null);
    d?.resoudre(ok);
  }
}
