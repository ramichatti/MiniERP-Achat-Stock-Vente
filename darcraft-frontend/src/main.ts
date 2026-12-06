import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { appliquerTheme } from './app/core/theme';
import { etiqueterTableaux } from './app/core/tableaux';

// Mode clair / sombre posé avant le premier affichage (pas de flash blanc en mode sombre)
appliquerTheme();
// Listes en cartes sur téléphone : titre de colonne sur chaque cellule
etiqueterTableaux();

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
