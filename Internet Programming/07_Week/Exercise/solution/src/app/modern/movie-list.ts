// MODERN — the legacy movie list, rewritten for Angular 22.
import { Component, computed, inject, signal } from '@angular/core';
import { Movie } from '../movie';
import { MovieCard } from './movie-card';
import { MovieStore } from './movie-store';

@Component({
  selector: 'app-movie-list',
  imports: [MovieCard],
  template: `
    <h2>Movies (modern)</h2>
    @if (movies.isLoading()) {
      <p>Loading…</p>
    } @else if (movies.error()) {
      <p role="alert">Could not load the movies.</p>
    } @else {
      <p>{{ movies.value().length }} movies. Selected: {{ selectedTitle() }}</p>
      @for (movie of movies.value(); track movie.id) {
        <app-movie-card [movie]="movie" [selected]="movie.id === selectedId()" (chosen)="select($event)" />
      }
    }
  `,
})
export class MovieList {
  // inject() instead of constructor injection.
  protected readonly movies = inject(MovieStore).movies;

  // State is a signal; derived state is computed() — no getter recalculated on every check.
  protected readonly selectedId = signal<number | undefined>(undefined);
  protected readonly selectedTitle = computed(
    () => this.movies.value().find((m) => m.id === this.selectedId())?.title ?? 'none',
  );

  protected select(movie: Movie): void {
    this.selectedId.set(movie.id);
  }
}
