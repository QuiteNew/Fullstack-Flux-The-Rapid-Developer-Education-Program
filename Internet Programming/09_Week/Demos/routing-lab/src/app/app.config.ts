import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { scenario } from './scenarios';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    scenario.inputBinding
      ? provideRouter(scenario.routes, withComponentInputBinding())
      : provideRouter(scenario.routes),
  ],
};
