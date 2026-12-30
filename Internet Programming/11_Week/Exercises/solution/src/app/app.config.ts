import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { NG_STATUS_CLASSES } from '@angular/forms/signals/compat';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(),
    // Signal Forms add no CSS classes by themselves. This asks for the same ng-invalid,
    // ng-touched… classes the older form APIs always added, so one stylesheet fits both
    // versions of exercise 1 (see styles.css).
    provideSignalFormsConfig({ classes: NG_STATUS_CLASSES }),
  ],
};
