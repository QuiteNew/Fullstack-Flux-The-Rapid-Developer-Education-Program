import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API } from '../shared/api';
import { PostsPage } from './posts-page';

// What json-server sends for a user: the server's shape, not the client model.
const userDto = (id: string | number, name: string) => ({
  id, name, username: name.split(' ')[0], email: '', address: { city: 'Skopje' }, company: { name: 'UACS' },
});

describe('exercise 5 — httpResource', () => {
  let http: HttpTestingController;

  // whenStable() waits for open requests, so before a flush we only run change detection.
  function open() {
    const fixture = TestBed.createComponent(PostsPage);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  function render(fixture: { detectChanges(): void }) {
    TestBed.tick();
    fixture.detectChanges();
  }

  function choose(page: HTMLElement, value: string) {
    const select = page.querySelector('select')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the user and their posts, with loading states first', async () => {
    const { fixture, page } = open();
    expect(page.textContent).toContain('Loading the user');
    expect(page.textContent).toContain('Loading posts');

    http.expectOne(`${API}/users/1`).flush(userDto(1, 'Leanne Graham'));
    http.expectOne(`${API}/posts?userId=1`).flush([{ id: 7, userId: 1, title: 'First post', body: '' }]);
    await fixture.whenStable();

    expect(page.querySelector('h3')?.textContent).toContain('Leanne Graham');
    expect(page.querySelector('ol')?.textContent).toContain('First post');
    expect(page.querySelector('.status')?.textContent).toContain('resolved');
  });

  it('shows an error for a missing user and an empty state for no posts', async () => {
    const { fixture, page } = open();
    http.expectOne(`${API}/users/1`).flush(userDto(1, 'x'));
    http.expectOne(`${API}/posts?userId=1`).flush([]);

    choose(page, '11');
    render(fixture);
    http.expectOne(`${API}/users/11`).flush({}, { status: 404, statusText: 'Not Found' });
    http.expectOne(`${API}/posts?userId=11`).flush([]);
    await fixture.whenStable();

    expect(page.querySelector('[role=alert]')?.textContent).toContain('User 11 could not be loaded (404)');
    expect(page.textContent).toContain('No posts.');
  });

  it('changing the user while a request runs cancels it; choosing nobody makes it idle', async () => {
    const { fixture, page } = open();
    const firstUser = http.expectOne(`${API}/users/1`);
    const firstPosts = http.expectOne(`${API}/posts?userId=1`);

    choose(page, '2');
    render(fixture);
    expect([firstUser.cancelled, firstPosts.cancelled]).toEqual([true, true]);
    http.expectOne(`${API}/users/2`).flush(userDto(2, 'Ervin'));
    http.expectOne(`${API}/posts?userId=2`).flush([]);

    choose(page, '');
    await fixture.whenStable();
    expect(page.querySelector('.status')?.textContent).toContain('idle');
    expect(page.textContent).toContain('Choose a user.');
  });

  async function openWithPosts() {
    const { fixture, page } = open();
    http.expectOne(`${API}/users/1`).flush(userDto('1', 'Leanne'));
    http.expectOne(`${API}/posts?userId=1`).flush([{ id: '1', userId: '1', title: 'Old post', body: '' }]);
    await fixture.whenStable();
    return { fixture, page };
  }

  it('5.7: adding a post sends a POST, then reloads the list', async () => {
    const { fixture, page } = await openWithPosts();
    const input = page.querySelector<HTMLInputElement>('form input')!;
    input.value = '  A new post ';
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const post = http.expectOne({ method: 'POST', url: `${API}/posts` });
    expect(post.request.body).toEqual({ userId: 1, title: 'A new post', body: '', likes: '0', publishedAt: expect.any(String) });
    post.flush({ id: 'x7', userId: '1', title: 'A new post', body: '' });
    await Promise.resolve();
    render(fixture);

    http.expectOne(`${API}/posts?userId=1`).flush([
      { id: '1', userId: '1', title: 'Old post', body: '' },
      { id: 'x7', userId: '1', title: 'A new post', body: '' },
    ]);
    await fixture.whenStable();
    expect([...page.querySelectorAll('.posts .title')].map((t) => t.textContent))
      .toEqual(['Old post', 'A new post']);
  });

  it('5.7: deleting sends a DELETE, then reloads; a failure shows a message', async () => {
    const { fixture, page } = await openWithPosts();
    page.querySelector<HTMLButtonElement>('ol li button')!.click();
    http.expectOne({ method: 'DELETE', url: `${API}/posts/1` }).flush({});
    await Promise.resolve();
    render(fixture);
    http.expectOne(`${API}/posts?userId=1`).flush([]);
    await fixture.whenStable();
    expect(page.textContent).toContain('No posts.');

    const input = page.querySelector<HTMLInputElement>('form input')!;
    input.value = 'Will fail';
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne({ method: 'POST', url: `${API}/posts` }).flush('down', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(page.querySelector('[role=alert]')?.textContent).toContain('Saving failed');
  });

  it('5.8: shows likes and dates, and sorts by likes as numbers', async () => {
    const { fixture, page } = open();
    http.expectOne(`${API}/users/1`).flush(userDto(1, 'Leanne'));
    http.expectOne(`${API}/posts?userId=1`).flush([
      { id: '1', userId: 1, title: 'Twelve', body: '', likes: '12', publishedAt: '2026-09-01T09:30:00.000Z' },
      { id: '2', userId: 1, title: 'Hundred', body: '', likes: '100', publishedAt: '2026-09-04T09:30:00.000Z' },
      { id: '3', userId: 1, title: 'Seven', body: '', likes: '7', publishedAt: '2026-09-06T09:30:00.000Z' },
    ]);
    await fixture.whenStable();
    const titles = () => [...page.querySelectorAll('.posts .title')].map((t) => t.textContent);
    expect(titles()).toEqual(['Seven', 'Hundred', 'Twelve']);                 // newest first
    expect(page.querySelector('.posts .meta')?.textContent).toContain('Sep 6, 2026');

    const order = page.querySelectorAll('select')[1]!;
    order.value = 'likes';
    order.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(titles()).toEqual(['Hundred', 'Twelve', 'Seven']);                // 100, 12, 7
  });

  it('reload() asks again for the same user', async () => {
    const { fixture, page } = open();
    http.expectOne(`${API}/users/1`).flush(userDto(1, 'x'));
    http.expectOne(`${API}/posts?userId=1`).flush([]);
    await fixture.whenStable();

    page.querySelector('button')!.click();
    render(fixture);
    expect(page.querySelector('.status')?.textContent).toContain('reloading');
    http.expectOne(`${API}/posts?userId=1`).flush([{ id: 1, userId: 1, title: 'New', body: '' }]);
    await fixture.whenStable();
    expect(page.querySelector('ol')?.textContent).toContain('New');
  });
});
