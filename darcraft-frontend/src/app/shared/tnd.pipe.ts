import { Pipe, PipeTransform } from '@angular/core';
import { LOCALE } from '../core/i18n/i18n';

const FORMAT = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Formate un montant en dinars tunisiens : 1 234,500 DT (FR) ou 1,234.500 DT (EN) — 3 décimales = millimes. */
@Pipe({ name: 'tnd' })
export class TndPipe implements PipeTransform {
  transform(valeur: number | null | undefined, symbole = true): string {
    const texte = FORMAT.format(Number(valeur ?? 0));
    return symbole ? `${texte} DT` : texte;
  }
}
