// MODERN — the legacy MovieService, rewritten for Angular 22.
import { Service } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Movie } from '../movie';

// @Service() is new in v22: a singleton provided for the whole app,
// the same as @Injectable({ providedIn: 'root' }), but shorter.
@Service()
export class MovieStore {
  // httpResource starts the request and exposes the result as signals:
  // value(), isLoading(), error(). No subscribe(), nothing to unsubscribe.
  readonly movies = httpResource<Movie[]>(() => 'movies.json', { defaultValue: [] });
}
