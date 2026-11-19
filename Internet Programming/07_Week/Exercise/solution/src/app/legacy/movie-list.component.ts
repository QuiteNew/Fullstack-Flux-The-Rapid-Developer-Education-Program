// LEGACY — see movie.service.ts.
// Run it in a new Angular 22 app and watch what happens: it compiles, and then...
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Movie } from '../movie';
import { MovieService } from './movie.service';
import { LegacyMovieCardComponent } from './movie-card.component';

@Component({
  selector: 'app-legacy-movie-list',
  standalone: true,
  imports: [CommonModule, LegacyMovieCardComponent],
  template: `
    <h2>Movies (legacy)</h2>
    <p *ngIf="loading">Loading…</p>
    <p *ngIf="!loading">{{ movies.length }} movies. Selected: {{ selectedTitle }}</p>
    <app-legacy-movie-card
      *ngFor="let movie of movies"
      [movie]="movie"
      [selected]="movie.id === selectedId"
      (chosen)="onChosen($event)"
    ></app-legacy-movie-card>
  `,
})
export class LegacyMovieListComponent implements OnInit {
  movies: Movie[] = [];
  loading = true;
  selectedId?: number;

  constructor(private movieService: MovieService) {}

  ngOnInit(): void {
    this.movieService.getMovies().subscribe((movies) => {
      this.movies = movies;
      this.loading = false;
    });
  }

  get selectedTitle(): string {
    const movie = this.movies.find((m) => m.id === this.selectedId);
    return movie ? movie.title : 'none';
  }

  onChosen(movie: Movie): void {
    this.selectedId = movie.id;
  }
}
