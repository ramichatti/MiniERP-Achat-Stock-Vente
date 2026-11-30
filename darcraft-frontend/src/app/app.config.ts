import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEnGb from '@angular/common/locales/en-GB';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, inject, LOCALE_ID, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { LOCALE } from './core/i18n/i18n';
import { ApplicationService } from './core/services/application.service';
import { TitreStrategie } from './core/titre.strategy';

registerLocaleData(localeFr, 'fr-FR');
registerLocaleData(localeEnGb, 'en-GB');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([authInterceptor])),
    // Langue choisie (FR / EN) : dates et nombres au format de cette langue
    { provide: LOCALE_ID, useValue: LOCALE },
    { provide: TitleStrategy, useClass: TitreStrategie },
    // Nom et logo de l'application chargés avant l'affichage (page de connexion comprise)
    provideAppInitializer(() => inject(ApplicationService).charger()),
  ],
};
