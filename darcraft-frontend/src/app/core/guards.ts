import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

/** Accès réservé aux utilisateurs connectés. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() ? true : inject(Router).createUrlTree(['/login']);
};

/**
 * Accès réservé au rôle ADMIN (tableau de bord, nouvel achat, écritures de stock, administration).
 * Un employé est renvoyé vers sa page d'accueil.
 */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estAdmin() ? true : inject(Router).createUrlTree([auth.accueil()]);
};

/** Page de connexion : redirige si déjà connecté. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() ? inject(Router).createUrlTree([auth.accueil()]) : true;
};

/** Racine de l'application : page d'accueil (commune aux deux rôles). */
export const accueilRedirect = () => inject(AuthService).accueil();
