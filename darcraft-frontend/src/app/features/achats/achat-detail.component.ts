import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommandeAchat, Parametres } from '../../core/models';
import { AchatService, ParametresService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { montantEnLettres } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { LogoComponent } from '../../shared/logo.component';
import { ModalComponent } from '../../shared/modal.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

/** Fiche « Facture d'achat » + version imprimable A4. Un achat est toujours réceptionné. */
@Component({
  selector: 'dc-achat-detail',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, LogoComponent, ModalComponent, FasttabComponent, FactboxComponent],
  templateUrl: './achat-detail.component.html',
  styleUrl: '../ventes/document.scss',
})
export class AchatDetailComponent implements OnInit {
  private readonly service = inject(AchatService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly id = input.required<string>();
  readonly achat = signal<CommandeAchat | null>(null);
  readonly parametres = signal<Parametres | null>(null);
  readonly action = signal(false);

  readonly suppressionOuverte = signal(false);
  readonly motif = signal('');

  readonly enLettres = computed(() => montantEnLettres(this.achat()?.montantTotal ?? 0));

  ngOnInit(): void {
    this.parametresService.parametres().subscribe((p) => this.parametres.set(p));
    this.service.trouver(Number(this.id())).subscribe((c) => this.achat.set(c));
  }

  imprimer(): void {
    window.print();
  }

  supprimer(): void {
    const c = this.achat()!;
    this.action.set(true);
    this.service.supprimer(c.id, this.motif().trim() || null).subscribe({
      next: () => {
        this.toast.success(t('Achat {numero} supprimé : {n} article(s) retirés du stock', { numero: c.numero, n: c.nombreArticles }));
        this.router.navigate(['/achats']);
      },
      error: () => this.action.set(false),
    });
  }
}
