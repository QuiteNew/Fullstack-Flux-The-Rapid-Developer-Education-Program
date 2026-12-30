// Demo 4 — injecting things that are not classes: tokens, values, factories.
// Run: node 04-tokens-and-factories.ts
//
// In an app these providers go in app.config.ts. Change the API_URL below and run it again:
// every service that asks for it gets the new value, and none of them had to change.

import '@angular/compiler';
import { InjectionToken, Injector, inject } from '@angular/core';

// A string has no class to use as its key — an InjectionToken stands in for it.
const API_URL = new InjectionToken<string>('API_URL');
const PAGE_SIZE = new InjectionToken<number>('PAGE_SIZE');
const MOVIES_URL = new InjectionToken<string>('MOVIES_URL');
const PLUGINS = new InjectionToken<string[]>('PLUGINS');

class MovieService {
  private readonly url = inject(MOVIES_URL);
  private readonly pageSize = inject(PAGE_SIZE);
  describe(): string {
    return `GET ${this.url}?pageSize=${this.pageSize}`;
  }
}

class Logger {
  log(message: string): string {
    return `[log] ${message}`;
  }
}
class AuditLog {}   // another name for the same thing

const injector = Injector.create({
  providers: [
    { provide: API_URL, useValue: 'https://api.example.com' },
    { provide: PAGE_SIZE, useValue: 20 },
    // A factory builds a value from other injected values.
    { provide: MOVIES_URL, useFactory: () => `${inject(API_URL)}/movies`, deps: [] },
    { provide: MovieService, useClass: MovieService, deps: [] },
    // multi: true collects every provider into an array — how Angular gathers interceptors.
    { provide: PLUGINS, useValue: 'spell-check', multi: true },
    { provide: PLUGINS, useValue: 'word-count', multi: true },
    // useExisting: an alias — the same instance under a second name.
    { provide: Logger, useClass: Logger, deps: [] },
    { provide: AuditLog, useExisting: Logger },
  ],
});

console.log(injector.get(MovieService).describe());
console.log('plugins:', injector.get(PLUGINS));
console.log('AuditLog is the Logger:', injector.get(AuditLog) === injector.get(Logger));
