import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { ApplicationService } from './services/application.service';
import { ToastService } from './services/toast.service';
import { t } from './i18n/i18n';

/** Page d'un module désactivé (adresse tapée, favori, ancien lien) : retour à l'accueil. */
export const moduleGuard: CanActivateChildFn = (_route, state) => {
  const app = inject(ApplicationService);
  if (app.lienActif(state.url)) return true;
  inject(ToastService).error(t('Ce module est désactivé dans les paramètres de l’application'));
  return inject(Router).parseUrl('/accueil');
};
