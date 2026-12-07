import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { t } from './i18n/i18n';
import {
  CONFIRMATION_REQUISE,
  ConfirmationAdminService,
  ENTETE_CONFIRMATION,
} from './services/confirmation-admin.service';
import { ToastService } from './services/toast.service';

/** API des pages protégées par la confirmation du mot de passe. */
const PROTEGEES = /\/api\/(utilisateurs|application|powerbi)(\/|\?|$)/;

/**
 * Pages Utilisateurs, Power BI et Paramètres de l'application : joint le jeton de confirmation aux
 * requêtes. Si l'API le refuse (confirmation expirée), redemande le mot de passe puis renvoie
 * la requête une fois, avec le nouveau jeton.
 */
export const confirmationInterceptor: HttpInterceptorFn = (req, next) => {
  if (!PROTEGEES.test(req.url)) return next(req);
  const confirmation = inject(ConfirmationAdminService);
  const toast = inject(ToastService);

  const envoyer = () => {
    const jeton = confirmation.jeton();
    return next(jeton ? req.clone({ setHeaders: { [ENTETE_CONFIRMATION]: jeton } }) : req);
  };

  return envoyer().pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 403 || err.error?.code !== CONFIRMATION_REQUISE) return throwError(() => err);
      return from(confirmation.demander()).pipe(
        switchMap((confirme) => {
          if (confirme) return envoyer();
          toast.warning(t('Action annulée : mot de passe non confirmé'));
          return throwError(() => err);
        }),
      );
    }),
  );
};
