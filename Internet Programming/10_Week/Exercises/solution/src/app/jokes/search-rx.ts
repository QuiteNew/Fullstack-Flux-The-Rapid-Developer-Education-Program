import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Joke, JokeApi, MIN_QUERY_LENGTH } from './joke-api';
import { SearchState, searchPipeline } from './search-pipeline';

// Exercise 6, the RxJS way: signal → observable → operators → signal.
//   query (a signal, what is typed) → toObservable → searchPipeline → toSignal → the template
@Component({
  selector: 'uacs-search-rx',
  templateUrl: './search-rx.html',
})
export class SearchRx {
  private readonly api = inject(JokeApi);
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly query = signal('');

  protected readonly results = toSignal(
    searchPipeline(
      toObservable(this.query), 
      (q) => this.api.search(q), 
      { wait: 300, minLength: MIN_QUERY_LENGTH }
    ),
    { initialValue: { status: 'idle' } as SearchState<Joke[]> },
  );
}
