import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Busy, busyInterceptor } from '../shared/busy';
import { API } from '../shared/api';
import { UserApi } from './user-api';
import { UsersPage } from './users-page';

// The server's shape (a DTO). The page shows the client model made from it.
const users = [
  { id: '2', name: 'Zoe', username: 'zoe', email: 'z@example.com', address: { city: 'Ohrid' }, company: { name: 'Z' } },
  { id: '1', name: 'Ana', username: 'ana', email: 'a@example.com', address: { city: 'Skopje' }, company: { name: 'A' } },
];

describe('exercise 4 — HttpClient in a service', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([busyInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends nothing until someone subscribes (HttpClient observables are cold)', () => {
    const request = TestBed.inject(UserApi).getUsers();
    http.expectNone(`${API}/users`);
    let names: string[] = [];
    request.subscribe((list) => (names = list.map((u) => u.name)));
    http.expectOne(`${API}/users`).flush(users);
    expect(names).toEqual(['Ana', 'Zoe']);
  });

  it('the page shows loading, then a sorted table', async () => {
    const fixture = TestBed.createComponent(UsersPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Loading users');

    http.expectOne(`${API}/users`).flush(users);
    await fixture.whenStable();
    const cells = [...page.querySelectorAll('tbody tr td:first-child')].map((td) => td.textContent);
    expect(cells).toEqual(['Ana', 'Zoe']);
  });

  it('a failed request becomes a message, not a crash', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(UsersPage);
    await fixture.whenStable();
    http.expectOne(`${API}/users`).flush('boom', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role=alert]')?.textContent)
      .toContain('The server had a problem');
    expect(error).toHaveBeenCalled();     // the details go to the console
  });

  it('the interceptor counts running requests, and a cancelled one counts as finished', () => {
    const busy = TestBed.inject(Busy);
    const api = TestBed.inject(UserApi);
    const first = api.getUsers().subscribe();
    api.getUsers().subscribe();
    expect(busy.running()).toBe(2);

    first.unsubscribe();                  // what switchMap does to an outdated request
    expect(busy.running()).toBe(1);

    const remaining = http.match(`${API}/users`);
    expect(remaining.map((r) => r.cancelled)).toEqual([true, false]);
    remaining[1]!.flush(users);
    expect(busy.busy()).toBe(false);
  });
});
