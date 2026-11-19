// LEGACY — see movie.service.ts.
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Movie } from '../movie';

@Component({
  selector: 'app-legacy-movie-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card" [ngClass]="{ selected: selected }" (click)="select()">
      <h3>{{ movie.title }} ({{ movie.year }})</h3>
      <p>Rating: {{ movie.rating }}</p>
      <span class="genre" *ngFor="let genre of movie.genres">{{ genre }}</span>
    </div>
  `,
  styles: [`
    .card { border: 1px solid #ccc; border-radius: 8px; padding: 0.5rem 1rem; margin: 0.5rem 0; cursor: pointer; }
    .selected { border-color: #c2410c; background: #fff7ed; }
    .genre { display: inline-block; margin-right: 0.4rem; padding: 0 0.5rem; border-radius: 999px; background: #eee; font-size: 0.85rem; }
  `],
})
export class LegacyMovieCardComponent {
  @Input() movie!: Movie;
  @Input() selected = false;
  @Output() chosen = new EventEmitter<Movie>();

  select(): void {
    this.chosen.emit(this.movie);
  }
}
