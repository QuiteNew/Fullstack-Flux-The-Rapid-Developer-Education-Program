// MODERN — the legacy movie card, rewritten for Angular 22.
import { Component, input, output } from '@angular/core';
import { Movie } from '../movie';

@Component({
  selector: 'app-movie-card',
  template: `
    <button type="button" class="card" [class.selected]="selected()" (click)="chosen.emit(movie())">
      <span class="title">{{ movie().title }} ({{ movie().year }})</span>
      <span>Rating: {{ movie().rating }}</span>
      <span>
        @for (genre of movie().genres; track genre) {
          <span class="genre">{{ genre }}</span>
        }
      </span>
    </button>
  `,
  styles: `
    .card { display: grid; gap: 0.3rem; width: 100%; text-align: left; font: inherit; border: 1px solid #ccc;
            border-radius: 8px; padding: 0.5rem 1rem; margin: 0.5rem 0; background: #fff; cursor: pointer; }
    .selected { border-color: #c2410c; background: #fff7ed; }
    .title { font-weight: 600; font-size: 1.1rem; }
    .genre { display: inline-block; margin-right: 0.4rem; padding: 0 0.5rem; border-radius: 999px; background: #eee; font-size: 0.85rem; }
  `,
})
export class MovieCard {
  // input() and output() instead of @Input() and @Output() with an EventEmitter.
  // Inputs are signals: read them with ().
  readonly movie = input.required<Movie>();
  readonly selected = input(false);
  readonly chosen = output<Movie>();
}
