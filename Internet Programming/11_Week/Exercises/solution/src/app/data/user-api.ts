import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from './api';
import { parseUser, toNewUserDto } from './dto';
import { Registration, User } from './models';

@Service()
export class UserApi {
  readonly #http = inject(HttpClient);

  /** POST /users with the server's shape; the answer comes back as the client model. */
  register(registration: Registration): Observable<User> {
    return this.#http.post<unknown>(`${API}/users`, toNewUserDto(registration)).pipe(map(parseUser));
  }
}
