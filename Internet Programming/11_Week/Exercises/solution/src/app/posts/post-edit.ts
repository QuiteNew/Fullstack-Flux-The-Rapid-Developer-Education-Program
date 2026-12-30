import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormField, FormRoot, apply, form } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API } from '../data/api';
import { parsePost } from '../data/dto';
import { PostChanges } from '../data/models';
import { PostApi } from '../data/post-api';
import { FieldErrors } from '../shared/field-errors';
import { HasUnsavedChanges } from '../shared/unsaved-changes';
import { emptyPost, postSchema } from './post-schema';

// Exercise 2: load → edit → save, with a guard for unsaved changes.
@Component({
  selector: 'uacs-post-edit',
  imports: [FormRoot, FormField, FieldErrors, RouterLink],
  templateUrl: './post-edit.html',
  // Closing the tab or reloading skips the router, so the guard cannot ask. The browser's own
  // beforeunload event can (it shows its own generic question; the text cannot be changed).
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class PostEdit implements HasUnsavedChanges {
  private readonly api = inject(PostApi);
  private readonly router = inject(Router);

  /** From the route, /posts/:id/edit (Lecture 09's withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly post = httpResource(() => `${API}/posts/${this.id()}`, { parse: parsePost });

  // The form edits a COPY of the loaded post. linkedSignal (Lecture 08) resets the copy whenever
  // a new post arrives, and can still be written to by the form in between.
  protected readonly model = linkedSignal<PostChanges>(() => {
    const post = this.post.hasValue() ? this.post.value() : null;
    return post === null ? { ...emptyPost } : { title: post.title, body: post.body, likes: post.likes };
  });

  protected readonly saved = signal(false);

  protected readonly form = form(this.model, (p) => apply(p, postSchema), {
    submission: {
      action: async () => {
        try {
          await firstValueFrom(this.api.update(this.id(), this.model()));
          // Saved: what is in the form is now what is on the server, so it is no longer dirty.
          // Reset first, THEN navigate, or the guard would ask about changes that are saved.
          this.form().reset(this.model());
          this.saved.set(true);
          await this.router.navigate(['/posts']);
          return undefined;
        } catch {
          return { kind: 'server', message: 'Saving failed. Is the server running (npm run api)?' };
        }
      },
    },
  });

  readonly dirty = computed(() => this.form().dirty());

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }
}
