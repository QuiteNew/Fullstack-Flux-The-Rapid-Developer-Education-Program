import { Observable, OperatorFunction, catchError, map, of, startWith } from 'rxjs';

/** The three things a request can be: still loading, done, or failed. */
export type LoadState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly value: T }
  | { readonly status: 'error'; readonly message: string };

/**
 * An operator is just a function from one observable to another (Lecture 06's pipe, again).
 * This one turns "a request that may fail" into "a stream of states that never fails":
 * loading first, then either the value or an error message.
 */
export function toLoadState<T>(): OperatorFunction<T, LoadState<T>> {
  return (source: Observable<T>) =>
    source.pipe(
      map((value): LoadState<T> => ({ status: 'loaded', value })),
      catchError((error: unknown) => of<LoadState<T>>({ status: 'error', message: describeError(error) })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
}

/** A message for the user. The details belong in the console, not on the page. */
export function describeError(error: unknown): string {
  console.error(error);
  const status = (error as { status?: number }).status;
  if (status === 0) return 'Could not reach the server. Are you online?';
  if (status === 404) return 'Not found.';
  if (status !== undefined && status >= 500) return 'The server had a problem. Try again later.';
  return 'Something went wrong.';
}
