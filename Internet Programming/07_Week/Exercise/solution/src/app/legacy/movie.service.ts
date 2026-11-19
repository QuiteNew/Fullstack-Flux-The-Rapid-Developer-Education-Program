// LEGACY — written the way most Angular code (and most AI answers) looked before signals.
// It still compiles in Angular 22. Exercise 4: find everything here that is outdated.
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Movie } from '../movie';

@Injectable({
  providedIn: 'root',
})
export class MovieService {
  constructor(private http: HttpClient) {}

  getMovies(): Observable<Movie[]> {
    return this.http.get<Movie[]>('movies.json');
  }
}
