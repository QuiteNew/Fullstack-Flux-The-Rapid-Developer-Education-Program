import { httpResource } from '@angular/common/http';
import { Component, computed, debounced, signal } from '@angular/core';
import { JOKES_API, Joke, MAX_RESULTS, MIN_QUERY_LENGTH, isClean } from './joke-api';

interface SearchResponse {
  readonly total: number;
  readonly result: readonly Joke[];
}

// Exercise 6, the signals way: the same box with no RxJS in sight.
//   query → debounced(…, 300) → httpResource → computed
// debounced() (experimental in Angular 22) is a resource whose value() changes only after
// the typing stops. httpResource re-runs when that value changes, and cancels a request that
// is still running — the switchMap behaviour, built in.
@Component({
  selector: 'uacs-search-signals',
  templateUrl: './search-signals.html',
})
export class SearchSignals {
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly query = signal('');

  // While the user is typing, value() keeps the last settled query.
  private readonly settled = debounced(() => this.query().trim(), 300);
  protected readonly settledQuery = computed(() => this.settled.value());

  protected readonly search = httpResource<SearchResponse>(() => {
    const query = this.settledQuery();
    return query.length < MIN_QUERY_LENGTH ? undefined : { url: `${JOKES_API}/search`, params: { query } };
  });

  protected readonly jokes = computed(() =>
    this.search.hasValue() ? this.search.value().result.filter(isClean).slice(0, MAX_RESULTS) : [],
  );
}
