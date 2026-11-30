import { Pipe, PipeTransform } from '@angular/core';
import { t } from './i18n';

/** {{ 'Nouvelle vente' | t }} · {{ '{n} article(s)' | t: { n: total } }} */
@Pipe({ name: 't' })
export class TPipe implements PipeTransform {
  transform(texte: string | null | undefined, params?: Record<string, unknown>): string {
    return texte ? t(texte, params) : '';
  }
}
