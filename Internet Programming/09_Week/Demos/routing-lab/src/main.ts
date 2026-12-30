import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { ACTIVE } from './app/scenarios';

bootstrapApplication(App, appConfig).catch((err: Error) => {
  // If the route table is invalid, the app never starts. Show why on the page, not only in the console.
  console.error(err);
  const box = document.createElement('pre');
  box.className = 'startup-error';
  box.textContent = `Scenario ${ACTIVE}: the app did not start.\n\n${err.message}`;
  document.body.append(box);
});
