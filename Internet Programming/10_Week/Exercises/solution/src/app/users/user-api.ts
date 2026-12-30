import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../shared/api';
import { User } from './user';
import { parseUsers } from './user-dto';
import { LoadState, toLoadState } from '../shared/load-state';

// Exercise 4. The service knows URLs and the server's shape; components only ever see User.
@Service()
export class UserApi {
  readonly #http = inject(HttpClient);

  /** Nothing is sent until someone subscribes: HttpClient observables are cold. */
  getUsers(): Observable<LoadState<User[]>> {
    return this.#http.get<unknown>(`${API}/users`).pipe(
      map(parseUsers),                                       // server shape → client shape (4.5)
      // A copy, then sort: new Angular 22 projects target ES2022, which has no toSorted.
      map((users) => [...users].sort((a, b) => a.name.localeCompare(b.name))),
      toLoadState()
    );
  }
}
