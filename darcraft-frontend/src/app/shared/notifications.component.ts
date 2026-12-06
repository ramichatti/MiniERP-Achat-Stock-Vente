import { Component, inject } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';
import { ConfirmService } from '../core/services/confirm.service';
import { ToastService } from '../core/services/toast.service';
import { ModalComponent } from './modal.component';

const ICONES: Record<string, string> = {
  success: 'bi-check-circle-fill',
  error: 'bi-x-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
  info: 'bi-info-circle-fill',
};

/** Conteneur global : notifications (barres de message) + boîte de confirmation. */
@Component({
  selector: 'dc-notifications',
  imports: [ModalComponent, TPipe],
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [attr.data-type]="t.type">
          <i class="bi" [class]="'bi ' + icone(t.type)"></i>
          <span class="grow">{{ t.message }}</span>
          <button class="btn-icon" (click)="toast.fermer(t.id)" [attr.aria-label]="'Fermer' | t"><i class="bi bi-x-lg"></i></button>
        </div>
      }
    </div>

    @let d = confirm.demande();
    <dc-modal [ouvert]="!!d" [titre]="d?.titre ?? ''" taille="sm" (fermer)="confirm.repondre(false)">
      <p style="margin: 0">{{ d?.message }}</p>
      <div modal-footer>
        <button class="btn" [class.btn-danger]="d?.danger" [class.btn-primary]="!d?.danger" (click)="confirm.repondre(true)">
          {{ d?.libelleConfirmer ?? ('Oui' | t) }}
        </button>
        <button class="btn" (click)="confirm.repondre(false)">{{ 'Non' | t }}</button>
      </div>
    </dc-modal>
  `,
  styles: `
    .toasts {
      position: fixed;
      top: calc(var(--bc-appbar-h) + 8px);
      inset-inline-end: 16px;
      z-index: 2000;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(420px, calc(100vw - 32px));
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 6px 8px 14px;
      background: var(--bc-bg);
      color: var(--bc-text);
      border-radius: var(--bc-radius);
      box-shadow: var(--bc-shadow-16);
      font-size: 13.5px;
      animation: pop 0.18s ease;
    }
    .toast > i { font-size: 16px; color: var(--bc-blue); }
    .toast[data-type='success'] { background: var(--bc-green-bg); }
    .toast[data-type='success'] > i { color: var(--bc-green); }
    .toast[data-type='error'] { background: var(--bc-red-bg); }
    .toast[data-type='error'] > i { color: var(--bc-red-bar); }
    .toast[data-type='warning'] { background: var(--bc-amber-bg); }
    .toast[data-type='warning'] > i { color: var(--bc-amber); }
  `,
})
export class NotificationsComponent {
  readonly toast = inject(ToastService);
  readonly confirm = inject(ConfirmService);

  icone(type: string): string {
    return ICONES[type] ?? ICONES['info']!;
  }
}
