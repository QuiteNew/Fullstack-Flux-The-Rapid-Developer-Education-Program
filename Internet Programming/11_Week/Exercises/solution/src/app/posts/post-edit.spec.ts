import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../data/api';
import { unsavedChangesGuard } from '../shared/unsaved-changes';
import { PostEdit } from './post-edit';
import { PostList } from './post-list';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// What json-server sends: the server's shape, with likes as text.
const postDto = { id: '2', userId: 1, title: 'qui est esse', body: 'Some text.', likes: '100', publishedAt: '2026-09-04T02:30:00.000Z' };

describe('exercise 2 — an edit form', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let page: HTMLElement;

  const field = (id: string) => page.querySelector<HTMLInputElement>(`#${id}`)!;
  const messages = () => [...page.querySelectorAll('.error')].map((e) => e.textContent?.trim());

  async function type(id: string, value: string) {
    const input = field(id);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
  }

  async function openPost() {
    const navigation = harness.navigateByUrl('/posts/2/edit');
    await wait(0);
    TestBed.tick();
    http.expectOne(`${API}/posts/2`).flush(postDto);
    await navigation;
    await harness.fixture.whenStable();
    page = harness.routeNativeElement!;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'posts', component: PostList },
            { path: 'posts/:id/edit', component: PostEdit, canDeactivate: [unsavedChangesGuard] },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.match(`${API}/posts?_sort=-publishedAt`).forEach((r) => r.flush([]));
    http.verify();
    vi.restoreAllMocks();
  });

  it('loads the post into the form; nothing is dirty yet', async () => {
    await openPost();
    expect(field('post-title').value).toBe('qui est esse');
    expect(field('post-likes').value).toBe('100');    // a number in the model, shown by a number input
    expect(page.querySelector('button[type=submit]')!.hasAttribute('disabled')).toBe(true);
    expect(page.textContent).toContain('No changes.');
  });

  it('validates as you go', async () => {
    await openPost();
    await type('post-title', 'Hi');
    await type('post-likes', '-3');
    expect(messages()).toEqual(['Use at least 5 characters.', 'Likes cannot be negative.']);
  });

  it('asks before leaving with unsaved changes, and stays if you say no', async () => {
    await openPost();
    await type('post-title', 'A better title');
    expect(page.textContent).toContain('You have unsaved changes.');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await harness.navigateByUrl('/posts');
    expect(confirm).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/posts/2/edit');
  });

  it('saves with PATCH in the server shape, then leaves without asking', async () => {
    await openPost();
    await type('post-title', 'A better title');
    await type('post-likes', '7');
    const confirm = vi.spyOn(window, 'confirm');

    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    const patch = http.expectOne({ method: 'PATCH', url: `${API}/posts/2` });
    expect(patch.request.body).toEqual({ title: 'A better title', body: 'Some text.', likes: '7' });
    patch.flush({ ...postDto, title: 'A better title', likes: '7' });
    await wait(10);
    TestBed.tick();
    http.expectOne(`${API}/posts?_sort=-publishedAt`).flush([]);   // the list we navigated to
    await harness.fixture.whenStable();

    expect(confirm).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/posts');
  });

  it('shows an error for a post that does not exist', async () => {
    const navigation = harness.navigateByUrl('/posts/999/edit');
    await wait(0);
    TestBed.tick();
    http.expectOne(`${API}/posts/999`).flush({ error: 'Not Found' }, { status: 404, statusText: 'Not Found' });
    await navigation;
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.textContent).toContain('Post 999 could not be loaded (404).');
  });
});
