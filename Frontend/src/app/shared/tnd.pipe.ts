import { Pipe, PipeTransform } from '@angular/core';
import { montant } from '../core/devise';

/**
 * Formate un montant dans la devise de l'application (TND par défaut) :
 * 1 234,500 DT (FR) ou 1,234.500 DT (EN) — 3 décimales pour le dinar (millimes), 2 pour les autres devises.
 */
@Pipe({ name: 'tnd' })
export class TndPipe implements PipeTransform {
  transform(valeur: number | null | undefined, symbole = true): string {
    return montant(valeur, symbole);
  }
}
