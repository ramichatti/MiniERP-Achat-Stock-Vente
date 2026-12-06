import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { ConfirmationAdminService } from './services/confirmation-admin.service';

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

/**
 * Pages Utilisateurs et Paramètres de l'application : l'administrateur saisit à nouveau son mot
 * de passe (valable 15 minutes). S'il annule, il reste sur la page en cours, ou revient à
 * l'accueil si la page protégée était la première ouverte (lien direct, actualisation).
 */
export const confirmationAdminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const confirmation = inject(ConfirmationAdminService);
  // Employé : refusé par adminGuard, sans demande de mot de passe
  if (!auth.estAdmin() || confirmation.jeton()) return true;
  if (await confirmation.demander()) return true;
  return router.navigated ? false : router.createUrlTree([auth.accueil()]);
};

/** Page de connexion : redirige si déjà connecté. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() ? inject(Router).createUrlTree([auth.accueil()]) : true;
};

/** Racine de l'application : page d'accueil (commune aux deux rôles). */
export const accueilRedirect = () => inject(AuthService).accueil();
