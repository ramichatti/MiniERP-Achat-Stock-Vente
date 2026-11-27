import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { CommandeAchat, Parametres } from '../../core/models';
import { AchatService, ParametresService } from '../../core/services/api.services';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { montantEnLettres } from '../../core/utils';
import { BadgeComponent } from '../../shared/badge.component';
import { FactboxComponent, FasttabComponent } from '../../shared/bc.components';
import { LogoComponent } from '../../shared/logo.component';
import { TndPipe } from '../../shared/tnd.pipe';

/** Fiche « Commande achat » : actions Valider / Réceptionner / Annuler + bon de commande imprimable. */
@Component({
  selector: 'dc-achat-detail',
  imports: [RouterLink, DatePipe, TndPipe, BadgeComponent, LogoComponent, FasttabComponent, FactboxComponent],
  templateUrl: './achat-detail.component.html',
  styleUrl: '../ventes/document.scss',
})
export class AchatDetailComponent implements OnInit {
  private readonly service = inject(AchatService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly id = input.required<string>();
  readonly commande = signal<CommandeAchat | null>(null);
  readonly parametres = signal<Parametres | null>(null);
  readonly action = signal(false);

  readonly enLettres = computed(() => montantEnLettres(this.commande()?.totalTTC ?? 0));
  readonly quantiteTotale = computed(() => this.commande()?.lignes.reduce((s, l) => s + l.quantite, 0) ?? 0);

  readonly etapes = computed(() => {
    const c = this.commande();
    const s = c?.statut;
    return [
      { label: 'Brouillon créé', detail: c?.creePar ?? '', fait: !!c, date: c?.createdAt ?? null },
      { label: 'Validée par l’administrateur', detail: '', fait: s === 'VALIDEE' || s === 'RECEPTIONNEE', date: null },
      { label: 'Marchandise réceptionnée', detail: c?.receptionnePar ?? '', fait: s === 'RECEPTIONNEE', date: c?.dateReception ?? null },
    ];
  });

  ngOnInit(): void {
    this.parametresService.parametres().subscribe((p) => this.parametres.set(p));
    this.service.trouver(Number(this.id())).subscribe((c) => this.commande.set(c));
  }

  imprimer(): void {
    window.print();
  }

  async valider(): Promise<void> {
    const c = this.commande()!;
    const ok = await this.confirm.confirmer({
      titre: 'Valider la commande',
      message: `Voulez-vous valider la commande ${c.numero} de ${c.fournisseurNom} (${c.totalTTC.toFixed(3)} DT) ? Elle ne pourra plus être modifiée.`,
      libelleConfirmer: 'Oui',
    });
    if (ok) this.executer(this.service.valider(c.id), 'Commande validée : en attente de réception');
  }

  async receptionner(): Promise<void> {
    const c = this.commande()!;
    const ok = await this.confirm.confirmer({
      titre: 'Réceptionner',
      message: `Voulez-vous réceptionner la commande ${c.numero} ? Les quantités des ${c.nombreLignes} ligne(s) seront ajoutées au stock et le coût moyen (CMUP) recalculé.`,
      libelleConfirmer: 'Oui',
    });
    if (ok) this.executer(this.service.receptionner(c.id), 'Marchandise réceptionnée : stock mis à jour');
  }

  async annuler(): Promise<void> {
    const c = this.commande()!;
    const ok = await this.confirm.confirmer({
      titre: 'Annuler la commande',
      message: `Voulez-vous annuler la commande ${c.numero} ?`,
      libelleConfirmer: 'Oui',
      danger: true,
    });
    if (ok) this.executer(this.service.annuler(c.id), 'Commande annulée');
  }

  async supprimer(): Promise<void> {
    const c = this.commande()!;
    const ok = await this.confirm.confirmer({
      titre: 'Supprimer la commande',
      message: `Voulez-vous supprimer le brouillon ${c.numero} ?`,
      libelleConfirmer: 'Oui',
      danger: true,
    });
    if (!ok) return;
    this.service.supprimer(c.id).subscribe(() => {
      this.toast.success('Brouillon supprimé');
      this.router.navigate(['/achats']);
    });
  }

  private executer(obs: Observable<CommandeAchat>, message: string): void {
    this.action.set(true);
    obs.subscribe({
      next: (c) => {
        this.commande.set(c);
        this.toast.success(message);
        this.action.set(false);
      },
      error: () => this.action.set(false),
    });
  }
}
