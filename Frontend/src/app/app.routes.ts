import { Routes } from '@angular/router';
import { moduleGuard } from './core/module.guard';
import { accueilRedirect, adminGuard, authGuard, confirmationAdminGuard, guestGuard } from './core/guards';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Connexion · DarCraft',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'mot-de-passe-oublie',
    canActivate: [guestGuard],
    title: 'Mot de passe oublié · DarCraft',
    loadComponent: () => import('./features/auth/mot-de-passe-oublie.component').then((m) => m.MotDePasseOublieComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    // Pages d'un module désactivé (Paramètres de l'application > Modules) : retour à l'accueil
    canActivateChild: [moduleGuard],
    children: [
      // Page d'accueil commune à l'administrateur et à l'employé
      { path: '', pathMatch: 'full', redirectTo: accueilRedirect },
      {
        path: 'accueil',
        title: 'Accueil',
        loadComponent: () => import('./features/accueil/accueil.component').then((m) => m.AccueilComponent),
      },
      {
        path: 'tableau-de-bord',
        canActivate: [adminGuard],
        title: 'Tableau de bord · DarCraft',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      // ---------- Ventes
      {
        path: 'ventes',
        title: 'Ventes · DarCraft',
        loadComponent: () => import('./features/ventes/ventes-list.component').then((m) => m.VentesListComponent),
      },
      {
        path: 'ventes/nouvelle',
        title: 'Nouvelle vente · DarCraft',
        loadComponent: () => import('./features/ventes/vente-document.component').then((m) => m.VenteDocumentComponent),
      },
      {
        path: 'ventes/:id',
        title: 'Facture · DarCraft',
        loadComponent: () => import('./features/ventes/vente-detail.component').then((m) => m.VenteDetailComponent),
      },
      // ---------- Achats
      {
        path: 'achats',
        title: 'Factures d’achat · DarCraft',
        loadComponent: () => import('./features/achats/achats-list.component').then((m) => m.AchatsListComponent),
      },
      {
        path: 'achats/nouveau',
        canActivate: [adminGuard],
        title: 'Nouvel achat · DarCraft',
        loadComponent: () => import('./features/achats/achat-form.component').then((m) => m.AchatFormComponent),
      },
      { path: 'achats/nouvelle', redirectTo: 'achats/nouveau' },
      {
        path: 'achats/:id',
        title: 'Facture d’achat · DarCraft',
        loadComponent: () => import('./features/achats/achat-detail.component').then((m) => m.AchatDetailComponent),
      },
      {
        path: 'fournisseurs',
        title: 'Fournisseurs · DarCraft',
        loadComponent: () => import('./features/fournisseurs/fournisseurs.component').then((m) => m.FournisseursComponent),
      },
      // ---------- Stock & catalogue
      {
        path: 'produits',
        title: 'Produits · DarCraft',
        loadComponent: () => import('./features/produits/produits.component').then((m) => m.ProduitsComponent),
      },
      {
        path: 'categories',
        title: 'Catégories · DarCraft',
        loadComponent: () => import('./features/produits/categories.component').then((m) => m.CategoriesComponent),
      },
      {
        path: 'stock',
        title: 'État du stock · DarCraft',
        loadComponent: () => import('./features/stock/etat-stock.component').then((m) => m.EtatStockComponent),
      },
      {
        path: 'a-commander',
        title: 'À commander · DarCraft',
        loadComponent: () => import('./features/stock/a-commander.component').then((m) => m.ACommanderComponent),
      },
      // ---------- Réclamations : l'employé réclame, l'administrateur traite (module activable)
      {
        path: 'reclamations',
        title: 'Réclamations · DarCraft',
        loadComponent: () => import('./features/reclamations/reclamations.component').then((m) => m.ReclamationsComponent),
      },
      {
        path: 'charges',
        canActivate: [adminGuard],
        title: 'Charges · DarCraft',
        loadComponent: () => import('./features/charges/charges.component').then((m) => m.ChargesComponent),
      },
      {
        path: 'stock/mouvements',
        title: 'Écritures de stock · DarCraft',
        loadComponent: () => import('./features/stock/mouvements.component').then((m) => m.MouvementsComponent),
      },
      // ---------- Power BI : tableaux ajoutés dans Administration > Gestion Power BI
      {
        path: 'reporting/:id',
        canActivate: [adminGuard],
        title: 'Power BI · DarCraft',
        loadComponent: () => import('./features/reporting/reporting.component').then((m) => m.ReportingComponent),
      },
      // ---------- Administration
      {
        path: 'utilisateurs',
        canActivate: [adminGuard, confirmationAdminGuard],
        title: 'Utilisateurs · DarCraft',
        loadComponent: () => import('./features/utilisateurs/utilisateurs.component').then((m) => m.UtilisateursComponent),
      },
      {
        path: 'administration/powerbi',
        canActivate: [adminGuard, confirmationAdminGuard],
        title: 'Power BI · Administration · DarCraft',
        loadComponent: () => import('./features/administration/powerbi-gestion.component').then((m) => m.PowerBiGestionComponent),
      },
      {
        path: 'administration/application',
        canActivate: [adminGuard, confirmationAdminGuard],
        title: 'Paramètres de l’application · DarCraft',
        loadComponent: () => import('./features/administration/application.component').then((m) => m.ApplicationComponent),
      },
      {
        path: 'profil',
        title: 'Mon profil · DarCraft',
        loadComponent: () => import('./features/profil/profil.component').then((m) => m.ProfilComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
