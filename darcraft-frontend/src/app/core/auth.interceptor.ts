import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { LANGUE, t } from './i18n/i18n';
import { AuthService } from './services/auth.service';
import { ToastService } from './services/toast.service';

/**
 * Ajoute le jeton JWT et la langue (Accept-Language) à chaque requête,
 * et centralise l'affichage des erreurs de l'API (messages traduits par le backend).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const estLogin = req.url.endsWith('/auth/login');

  // Jeton envoyé seulement s'il est encore valide (un jeton expiré ferait échouer même les pages publiques).
  const token = auth.estConnecte() ? auth.token : null;
  const entetes: Record<string, string> = { 'Accept-Language': LANGUE };
  if (token && !estLogin) {
    entetes['Authorization'] = `Bearer ${token}`;
  }
  req = req.clone({ setHeaders: entetes });

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (!estLogin) {
        if (err.status === 401) {
          toast.warning(t('Votre session a expiré. Veuillez vous reconnecter.'));
          auth.logout();
        } else if (err.status === 0) {
          toast.error(t('Serveur injoignable : vérifiez que le backend DarCraft est démarré (port 8080).'));
        } else {
          toast.error(err.error?.message ?? t('Une erreur est survenue. Veuillez réessayer.'));
        }
      }
      return throwError(() => err);
    }),
  );
};
