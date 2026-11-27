import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './services/auth.service';
import { ToastService } from './services/toast.service';

/**
 * Ajoute le jeton JWT à chaque requête et centralise l'affichage des erreurs de l'API.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const estLogin = req.url.endsWith('/auth/login');

  // Jeton envoyé seulement s'il est encore valide (un jeton expiré ferait échouer même les pages publiques).
  const token = auth.estConnecte() ? auth.token : null;
  if (token && !estLogin) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (!estLogin) {
        if (err.status === 401) {
          toast.warning('Votre session a expiré. Veuillez vous reconnecter.');
          auth.logout();
        } else if (err.status === 0) {
          toast.error('Serveur injoignable : vérifiez que le backend DarCraft est démarré (port 8080).');
        } else {
          toast.error(err.error?.message ?? 'Une erreur est survenue. Veuillez réessayer.');
        }
      }
      return throwError(() => err);
    }),
  );
};
