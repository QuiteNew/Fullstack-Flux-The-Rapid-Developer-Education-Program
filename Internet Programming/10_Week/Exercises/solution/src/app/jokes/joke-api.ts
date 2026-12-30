import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

// Exercise 6 — the Chuck Norris API from Lecture 05, now through HttpClient.
export interface Joke {
  readonly id: string;
  readonly value: string;
  readonly categories: readonly string[];
}

interface SearchResponse {
  readonly total: number;
  readonly result: readonly Joke[];
}

export const JOKES_API = 'https://api.chucknorris.io/jokes';
/** The API answers 400 Bad Request for shorter queries. */
export const MIN_QUERY_LENGTH = 3;
export const MAX_RESULTS = 20;

export const isClean = (joke: Joke) => !joke.categories.includes('explicit');

@Service()
export class JokeApi {
  readonly #http = inject(HttpClient);

  search(query: string): Observable<Joke[]> {
    const params = new HttpParams().set('query', query);
    return this.#http
      .get<SearchResponse>(`${JOKES_API}/search`, { params })
      .pipe(map((response) => response.result.filter(isClean).slice(0, MAX_RESULTS)));
  }
}
