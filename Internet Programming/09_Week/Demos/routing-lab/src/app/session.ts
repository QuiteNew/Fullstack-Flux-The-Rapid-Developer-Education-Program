import { Service, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

@Service()
export class Session {
  readonly loggedIn = signal(false);
}

// A guard is a function. The router calls it in an injection context, so inject() works.
export const authGuard: CanActivateFn = (_route, state) =>
  inject(Session).loggedIn()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
