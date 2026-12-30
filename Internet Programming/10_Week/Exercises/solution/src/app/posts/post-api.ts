import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../shared/api';
import { NewPost, Post } from '../users/user';
import { parsePosts, toNewPostDto } from '../users/user-dto';

// Exercise 5.7: writing. Reading is done by httpResource; changing data is a one-off request,
// which is HttpClient's job. With json-server the changes are really saved, in server/db.json.
// The mapping works in both directions: client → server on the way out, server → client back.
@Service()
export class PostApi {
  readonly #http = inject(HttpClient);

  /** POST /posts. The answer is the saved post, with the id the server gave it. */
  create(post: NewPost): Observable<Post> {
    return this.#http
      .post<unknown>(`${API}/posts`, toNewPostDto(post, new Date()))
      .pipe(map((saved) => parsePosts([saved])[0]!));
  }

  /** DELETE /posts/{id} */
  remove(id: string): Observable<unknown> {
    return this.#http.delete(`${API}/posts/${id}`);
  }
}
