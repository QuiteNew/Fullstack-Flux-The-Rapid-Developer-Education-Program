import { HttpInterceptorFn } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

/** How many HTTP requests are running right now. */
@Service()
export class Busy {
  readonly #running = signal(0);
  readonly running = this.#running.asReadonly();
  readonly busy = computed(() => this.#running() > 0);

  started(): void {
    this.#running.update((n) => n + 1);
  }

  finished(): void {
    this.#running.update((n) => n - 1);
  }
}

/**
 * An interceptor sees every request HttpClient sends, and every response it gets back.
 * finalize runs when the request completes, fails, or is cancelled (unsubscribed), so the
 * counter goes back down in all three cases — including requests a switchMap threw away.
 */
export const busyInterceptor: HttpInterceptorFn = (request, next) => {
  const busy = inject(Busy);
  busy.started();
  return next(request).pipe(finalize(() => busy.finished()));
};
