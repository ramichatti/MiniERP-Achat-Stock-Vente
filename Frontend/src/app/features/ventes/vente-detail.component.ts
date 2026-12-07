import { DatePipe } from '@angular/common';
import { AvatarComponent } from '../../shared/avatar.component';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Parametres, Vente } from '../../core/models';
import { libelleModePaiement } from '../../core/referentiels';
import { ParametresService, VenteService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { montantEnLettres } from '../../core/utils';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { LogoComponent } from '../../shared/logo.component';
import { ModalComponent } from '../../shared/modal.component';
import { TndPipe } from '../../shared/tnd.pipe';
import { t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';

/** Fiche « Facture vente » + version imprimable A4. Une vente est toujours validée. */
@Component({
  selector: 'dc-vente-detail',
  imports: [TPipe, RouterLink, DatePipe, TndPipe, LogoComponent, ModalComponent, FasttabComponent, FactboxComponent, AvatarComponent],
  templateUrl: './vente-detail.component.html',
  styleUrl: './document.scss',
})
export class VenteDetailComponent implements OnInit {
  private readonly service = inject(VenteService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly id = input.required<string>();
  readonly vente = signal<Vente | null>(null);
  readonly parametres = signal<Parametres | null>(null);
  readonly action = signal(false);

  readonly suppressionOuverte = signal(false);
  readonly motif = signal('');

  readonly enLettres = computed(() => montantEnLettres(this.vente()?.totalTTC ?? 0));
  readonly modePaiement = computed(() => libelleModePaiement(this.vente()?.modePaiement));

  ngOnInit(): void {
    this.parametresService.parametres().subscribe((p) => this.parametres.set(p));
    this.service.trouver(Number(this.id())).subscribe((v) => this.vente.set(v));
  }

  imprimer(): void {
    window.print();
  }

  supprimer(): void {
    const v = this.vente()!;
    this.action.set(true);
    this.service.supprimer(v.id, this.motif().trim() || null).subscribe({
      next: () => {
        this.toast.success(t('Vente {numero} supprimée : {n} article(s) remis en stock', { numero: v.numero, n: v.nombreArticles }));
        this.router.navigate(['/ventes']);
      },
      error: () => this.action.set(false),
    });
  }
}
