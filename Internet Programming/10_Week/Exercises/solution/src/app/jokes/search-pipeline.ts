import { Observable, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { LoadState, toLoadState } from '../shared/load-state';

/** What the page shows: nothing yet, a query that is too short, or a search's state. */
export type SearchState<T> = { readonly status: 'idle' } | { readonly status: 'too-short' } | LoadState<T>;

/**
 * The whole search box as one function, so it can be tested with marble diagrams:
 *
 *   keystrokes → wait for a pause → trim → skip repeats → (search, cancelling the previous one)
 *
 * The catchError inside toLoadState sits on the INNER observable. A failed search becomes an
 * error state, and the box keeps working. Placed on the outer stream, one error would end it.
 */
export function searchPipeline<T>(
  queries: Observable<string>,
  search: (query: string) => Observable<T>,
  options: { wait: number; minLength: number },
): Observable<SearchState<T>> {
  return queries.pipe(
    debounceTime(options.wait),
    map((query) => query.trim()),
    distinctUntilChanged(),
    switchMap((query): Observable<SearchState<T>> => {
      if (query === '') return of({ status: 'idle' });
      if (query.length < options.minLength) return of({ status: 'too-short' });
      return search(query).pipe(toLoadState());
    }),
  );
}
