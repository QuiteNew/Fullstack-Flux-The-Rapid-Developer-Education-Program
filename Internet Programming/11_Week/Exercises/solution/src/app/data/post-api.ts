import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from './api';
import { parsePost, toPostPatchDto } from './dto';
import { Post, PostChanges } from './models';

// Reads are httpResources in the components; writes are one-off HttpClient calls (Lecture 10).
@Service()
export class PostApi {
  readonly #http = inject(HttpClient);

  /** PATCH sends only what changes; the answer is the whole saved post. */
  update(id: string, changes: PostChanges): Observable<Post> {
    return this.#http.patch<unknown>(`${API}/posts/${id}`, toPostPatchDto(changes)).pipe(map(parsePost));
  }
}
