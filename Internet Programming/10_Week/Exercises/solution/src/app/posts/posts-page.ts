import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API } from '../shared/api';
import { Post } from '../users/user';
import { parsePosts, parseUser } from '../users/user-dto';
import { PostApi } from './post-api';

type Order = 'newest' | 'likes';

// Exercise 5: the same kind of data with httpResource. No service method, no observable, no
// operator: the resource has value(), isLoading(), error() and status() built in, and it
// fetches again whenever a signal it reads changes. Changing the user while a request is still
// running cancels that request.
@Component({
  selector: 'uacs-posts-page',
  imports: [DatePipe],
  templateUrl: './posts-page.html',
})
export class PostsPage {
  private readonly api = inject(PostApi);

  protected readonly ids = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  protected readonly userId = signal<string | undefined>('1');
  protected readonly order = signal<Order>('newest');
  protected readonly saving = signal(false);
  protected readonly saveError = signal('');

  // Returning undefined means "no request": the resource goes idle.
  // parse turns the raw JSON (unknown) into the client model, the same function the services use.
  protected readonly user = httpResource(
    () => {
      const id = this.userId();
      return id === undefined ? undefined : `${API}/users/${id}`;
    },
    { parse: parseUser },
  );

  // The request object form: query parameters are encoded for you (Lecture 05's URLSearchParams).
  protected readonly posts = httpResource(
    () => {
      const id = this.userId();
      return id === undefined ? undefined : { url: `${API}/posts`, params: { userId: id } };
    },
    { parse: parsePosts, defaultValue: [] },
  );

  // 5.8: sorting is easy now that likes is a number and publishedAt a Date. On the raw strings,
  // "most liked" would put "7" before "12" before "100".
  protected readonly sorted = computed(() => {
    const posts = this.posts.hasValue() ? [...this.posts.value()] : [];
    return this.order() === 'likes'
      ? posts.sort((a, b) => b.likes - a.likes)
      : posts.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
  });

  protected choose(value: string): void {
    this.userId.set(value === '' ? undefined : value);
  }

  // 5.7: write, then reload. firstValueFrom (Class 19) turns the one-off request into a promise.
  // While saving, the buttons are disabled: the exhaustMap idea, for a button.
  protected async add(title: string): Promise<void> {
    const userId = this.userId();
    if (userId === undefined || title.trim() === '') return;
    await this.save(() => firstValueFrom(this.api.create({ userId, title: title.trim(), body: '' })));
  }

  protected async remove(post: Post): Promise<void> {
    await this.save(() => firstValueFrom(this.api.remove(post.id)));
  }

  private async save(request: () => Promise<unknown>): Promise<void> {
    this.saving.set(true);
    this.saveError.set('');
    try {
      await request();
      this.posts.reload();
    } catch {
      this.saveError.set('Saving failed. Is the server running (npm run api)?');
    } finally {
      this.saving.set(false);
    }
  }
}
