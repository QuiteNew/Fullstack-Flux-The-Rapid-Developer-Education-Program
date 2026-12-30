# Class 20 — Observables in Angular

Companion notes for `Class20-AngularObservables.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

[Class 19](Class19-Observables.md) introduced observables and RxJS without Angular: streams of
values over time, operators chained with `pipe`, `switchMap` for "only the latest counts", and
`unsubscribe()` for cancelling. This class puts them into Angular, which brings in three things
from earlier lectures:

- **Lecture 05** — `fetch`, JSON that is typed but not checked, `AbortController`, and the
  loading, error and empty states of a page that talks to a server
  ([Class 10](../../Lecture05/Materials/Class10-WebapiFetch.md)).
- **Lecture 08** — signals: `signal`, `computed`, `effect`, and how a template knows when to
  update ([Class 16](../../Lecture08/Materials/Class16-Signals.md)).
- **Lecture 09** — services, `inject()` and the injection context
  ([Class 17](../../Lecture09/Materials/Class17-ServicesDI.md)), and routing
  ([Class 18](../../Lecture09/Materials/Class18-Routing.md)), which promised that loading data
  for an `id` would be "the subject of Lecture 10".

The main question of the class: Angular now has **two** reactive tools, signals and
observables. Where does each one belong, and how do you move data from one to the other without
leaking subscriptions? The short answer, which the rest of these notes explain: **state in
signals, events over time in observables, and convert at the edge**. For the most common job
of all, "load something from a server", Angular 22 has a third tool, the **resource**, which
hides the observable completely.

Every example comes from the Lecture 10 solution project (`Lecture10/Exercises/solution`),
generated with Angular CLI 22.2.7 (`ng new solution --prefix uacs`). Its lockfile installs
Angular **22.3.0** and RxJS 7.8.2, and that is what the tests ran against. It builds without
warnings and its 25 tests pass. The tests use Angular's `HttpTestingController` (a fake server:
the test decides what each request answers, and can see whether a request was cancelled) and
RxJS's `TestScheduler` (marble tests on a virtual clock). Every claim below about how Angular
behaves was either checked by one of those tests or by a temporary test written for these notes
against the same project. Where a claim comes from the type definitions in `node_modules`
instead, the notes say so.

The app has four pages, one per exercise in
[Exercises10-Tasks.md](../Exercises/Exercises10-Tasks.md):

| Page | Exercise | What it shows |
|---|---|---|
| `/users` | [4](../Exercises/Exercises10-Tasks.md#exercise-4--httpclient) | `HttpClient` in a service, `toSignal`, a custom operator, an interceptor |
| `/posts` | [5](../Exercises/Exercises10-Tasks.md#exercise-5--httpresource) | two `httpResource`s that follow a `<select>`; adding and deleting posts |
| `/search` | [6](../Exercises/Exercises10-Tasks.md#exercise-6--search-as-you-type-homework) | the search box with RxJS |
| `/search-signals` | 6 | the same search box with signals only |

`/users` and `/posts` read from a local **json-server** (`npm run api`, see
[A backend of your own](#a-backend-of-your-own-json-server)); the search pages use the real
Chuck Norris API, so they need the internet.

**Contents**

1. [Where Angular uses observables](#1-where-angular-uses-observables-slide-3)
2. [HttpClient](#2-httpclient-slide-4)
3. [Subscribing safely](#3-subscribing-safely-slide-5)
4. [Signals and observables](#4-signals-and-observables-slide-6)
5. [Resources](#5-resources-slide-7)
6. [A search box](#6-a-search-box-slide-8)
7. [Errors](#7-errors-slide-9)
8. [Common mistakes](#8-common-mistakes)
9. [Vocabulary](#9-vocabulary)

---

## 1. Where Angular uses observables (slide 3)

Angular has used RxJS since Angular 2, long before it had signals. Until recently, almost
everything that changed over time was an observable. Today signals hold component state, but
several important APIs still give you observables. You will meet them in new code, and you will
meet even more of them in older code.

### HttpClient

Every `HttpClient` method (`get`, `post`, `put`, `delete`, …) returns an `Observable`. That is
the subject of section 2, and the reason this class exists.

### Router events and parameters

The router describes navigation as a stream of events: `Router.events` is an
`Observable<Event>` (navigation started, guards checked, navigation ended, …). And the "older
way" of reading route parameters from
[Class 18](../../Lecture09/Materials/Class18-Routing.md#the-older-way-activatedroute),
`ActivatedRoute.paramMap`, is an `Observable<ParamMap>`. (Both types are as declared in
`@angular/router`'s type definitions.) With `withComponentInputBinding()` you rarely need
`paramMap` any more, but `Router.events` is still how you react to "a navigation just
finished".

### Reactive forms: `valueChanges`

In the forms package that you will see in older code, every form control has
`valueChanges: Observable<TValue>`, which emits every time the value changes. Search boxes in
older Angular code are usually built from `control.valueChanges.pipe(debounceTime(300), …)`.
Next lecture introduces **Signal Forms**, where the form's value is a signal instead.

### Older code: `EventEmitter` outputs and services built on Subjects

Before `output()` ([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#output-and-emit)),
components declared outputs as `@Output() picked = new EventEmitter<string>()`. `EventEmitter`
is an RxJS **`Subject`** underneath: in the type definitions it is declared as
`interface EventEmitter<T> extends Subject<T>, OutputRef<T>`, and at run time
`new EventEmitter() instanceof Subject` is `true` (checked). That is why old code sometimes
calls `.subscribe()` on an output, or `.pipe()` on it.

The modern `output()` is *not* an observable. If you need one, `outputToObservable()` from
`@angular/core/rxjs-interop` converts it (checked: emitting on the output delivers the value to
the observable's subscriber).

Similarly, before signals, the standard way to keep shared state in a service was a
`BehaviorSubject` (Class 19,
[section 8](Class19-Observables.md#8-hot-cold-and-subjects-slide-10)):

```ts
// Older style: state in a service as a BehaviorSubject
private readonly todos$ = new BehaviorSubject<Todo[]>([]);
readonly todos = this.todos$.asObservable();
add(todo: Todo) { this.todos$.next([...this.todos$.value, todo]); }
```

This is exactly what [Class 17](../../Lecture09/Materials/Class17-ServicesDI.md#5-state-in-a-service-slide-7)
did with a private writable signal and a public read-only view. The signal version is shorter
and needs no subscriptions. When you meet the `BehaviorSubject` version, read it as "a signal,
written the long way".

> **Rule of thumb:** in new code, observables come *into* your app from Angular's APIs
> (HTTP, router, forms) and from user events over time. Your own state lives in signals.

---

## 2. HttpClient (slide 4)

### `provideHttpClient()` in `app.config.ts`

`HttpClient` is a service ([Class 17](../../Lecture09/Materials/Class17-ServicesDI.md)), and its
configuration lives in `app.config.ts`, next to the router's. This is the solution's
`src/app/app.config.ts`:

```ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // HttpClient uses fetch by default in Angular 22; withFetch() is no longer needed.
    provideHttpClient(withInterceptors([busyInterceptor])),
  ],
};
```

Most tutorials say that without `provideHttpClient()` you cannot inject `HttpClient`. That was
true for a long time, but not in Angular 22: `HttpClient` is now `providedIn: 'root'`, and a
temporary test with no providers at all could inject it. You still write `provideHttpClient()`,
because it is the place where `HttpClient` is **configured**: `withInterceptors([...])` (explained
at the end of this section) and the other `with…()` features go inside it. Writing it also tells
the reader, at a glance, that the app talks to a server.

### The fetch backend by default (v22)

`HttpClient` does not talk to the network itself; it hands the request to a **backend**. For
most of Angular's history that backend used `XMLHttpRequest`, the API that came before `fetch`.
In Angular 22 the default backend uses **`fetch`**, the same API you used in
[Lecture 05](../../Lecture05/Materials/Class10-WebapiFetch.md#5-fetch-basics-slide-6). You will
still see `provideHttpClient(withFetch())` in many projects and tutorials. In Angular 22,
`withFetch()` is marked deprecated with the note "`withFetch` is not required anymore", and a
new `withXhr()` switches back to `XMLHttpRequest` if you ever need it (the type definitions'
note on `withFetch()` says, for example, that `fetch` cannot report upload progress).

So what does `HttpClient` add on top of `fetch`? Compared with the `getJson` wrapper you wrote
in Lecture 05:

| Lecture 05, `fetch` by hand | `HttpClient` |
|---|---|
| check `response.ok` yourself; `fetch` does not fail on 404 | a 404 or 500 is an **error** in the observable |
| `await response.json()` | the body is parsed as JSON for you |
| `new URL(...)` + `searchParams.set(...)` | `{ params }` option, encoded for you |
| an `AbortController` per request | **unsubscribe** cancels the request |
| a fake `fetch` in tests | `HttpTestingController` |
| wrap every call to add a header | **interceptors** |

The first row is worth remembering: the "number one bug" of
[Class 10](../../Lecture05/Materials/Class10-WebapiFetch.md#the-number-one-bug-fetch-does-not-fail-on-404)
does not exist with `HttpClient`. A 404 arrives as an error of type `HttpErrorResponse` with
`status` 404, and a request that never reached the server arrives as an `HttpErrorResponse`
with `status` 0 (both checked with a temporary test).

### `get<T>`, `post`, `put`, `delete` — each returns an observable

The solution keeps HTTP inside a service. `src/app/users/user-api.ts`:

```ts
// Exercise 4. The service knows URLs and the server's shape; components only ever see User.
@Service()
export class UserApi {
  readonly #http = inject(HttpClient);

  /** Nothing is sent until someone subscribes: HttpClient observables are cold. */
  getUsers(): Observable<User[]> {
    return this.#http.get<unknown>(`${API}/users`).pipe(
      map(parseUsers),                                       // server shape → client shape (4.5)
      // A copy, then sort: new Angular 22 projects target ES2022, which has no toSorted.
      map((users) => [...users].sort((a, b) => a.name.localeCompare(b.name))),
    );
  }
}
```

Three things about the observable that `get` returns. They are what makes `HttpClient` different
from a promise ([Class 19, section 3](Class19-Observables.md#3-observables-vs-promises-slide-5)):

1. **It is cold.** Calling `getUsers()` sends nothing. The request is sent when somebody
   subscribes, and **each subscription sends a new request**. The solution's first test proves
   it (`src/app/users/users.spec.ts`):

   ```ts
   it('sends nothing until someone subscribes (HttpClient observables are cold)', () => {
     const request = TestBed.inject(UserApi).getUsers();
     http.expectNone(`${API}/users`);
     let names: string[] = [];
     request.subscribe((list) => (names = list.map((u) => u.name)));
     http.expectOne(`${API}/users`).flush(users);
     expect(names).toEqual(['Ana', 'Zoe']);
   });
   ```

   The opposite mistake follows from this: subscribing twice (say, once with the `async` pipe
   and once in code) sends the request twice.

2. **It emits one value and completes.** An HTTP request has one answer. Unlike a stream of
   keystrokes, you do not have to end it yourself.

3. **Unsubscribing cancels the request.** If the component is destroyed, or `switchMap` moves
   on to a newer query, the request is aborted, just like `controller.abort()` in Lecture 05.
   The tests check this with `HttpTestingController`, whose test requests have a `cancelled`
   flag (section 3 shows the test).

The other methods work the same way: `post<T>(url, body)`, `put<T>(url, body)`,
`delete<T>(url)` all return a cold observable. A `post` that nobody subscribes to is never
sent, which surprises people more than an unsent `get` does.

The two `map`s in `getUsers()` are ordinary Class 19 material: the service turns "what the
server sends" into "what the app wants" (checked, reshaped, sorted), so no component has to.
`parseUsers` is the subject of [Server shape, client shape](#server-shape-client-shape) below.

### Typed — but not validated (Lecture 05)

`get<User[]>(...)` would return `Observable<User[]>`, and TypeScript would believe it. But
nothing checks the JSON at run time. The `<User[]>` is a promise **you** make to the compiler,
exactly like `as Joke` in Lecture 05 ([The types are a promise nobody checks](../../Lecture05/Materials/Class10-WebapiFetch.md#the-types-are-a-promise-nobody-checks)).
That is why the solution asks for `get<unknown>(...)` instead: it admits that it does not know
what arrives yet, and `parseUsers` checks the parts it relies on (with type guards like Lecture
05's `isJoke`) before turning them into `User`s. A wrong shape then becomes one clear error
("The server sent a user in an unexpected shape.") instead of an `undefined` deep inside a template.

Note also the ES2022 detail in the comment: a new Angular 22 project compiles for ES2022, where
`toSorted` does not exist (`TS2550`), so the code copies and sorts
([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#the-target-is-es2022)).

### A backend of your own: json-server

Reading from a public API is fine, but to show **writes** (adding, changing, deleting) you need
a server that really saves them. JSONPlaceholder only pretends: its `POST` answers `201` with
an id, but the next `GET` does not have the new item. Writing a real backend is not this
course's topic, so the solution uses **[json-server](https://github.com/typicode/json-server)**:
give it a JSON file, and it serves a full REST API for every array in it.

```bash
npm run api        # in a second terminal, next to npm start
```

The script (in `package.json`) is `node server/prepare.mjs && json-server server/db.json`, and
it serves `http://localhost:3000`:

| Request | What it does |
|---|---|
| `GET /posts`, `GET /posts/3` | the list, one item (or `404`) |
| `GET /posts?userId=1` | filter by a field |
| `GET /posts?title:contains=qui` | case-insensitive search (also `:gt`, `:lt`, `:ne`, `:in`, `:startsWith`…) |
| `GET /posts?_sort=-id` | sort, `-` for descending |
| `POST /posts` | create; answers `201` with the saved item and a generated id |
| `PATCH /posts/3`, `PUT /posts/3` | change some fields / replace the whole item |
| `DELETE /posts/3` | delete; `404` if it does not exist |

Every change is **written back to the file**. That is why the solution keeps the data in git as
`server/db.seed.json` and lets the server work on a copy, `server/db.json`, which git ignores.
`npm run api:reset` throws your changes away. json-server also watches the file: edit `db.json`
by hand while it runs, and the next request sees the change. It sends CORS headers that allow
any origin, so the Angular app on port 4200 can call it on port 3000.

Three things to know about the current version (1.0.0-beta.15, checked by running it):

- **Ids are always strings**, even if the file has `"id": 1`. Hence `id: string` in `user.ts`.
- **A query value that looks like a number is compared as a number.** `?userId=1` matches
  `"userId": 1` but **not** `"userId": "1"`. So foreign keys like `userId` stay numbers in the
  data, while ids are strings. (We found this the hard way: with string `userId`s the posts page
  said "No posts." for everyone.)
- **Version 0.17 syntax is silently wrong.** Most tutorials, and most AI answers, use
  `?_limit=5`, `?q=word` or `--delay 500`. In 1.x the first two are treated as filters on fields
  called `_limit` and `q`, and the answer is an **empty list** with status `200`, not an error.
  Use `_page`/`_per_page`, `field:contains=`, and DevTools' network throttling instead.

Exercise 5.7 uses it to write. Reading stays with `httpResource`; a write is a one-off request,
so it is an `HttpClient` call in a small service (`src/app/posts/post-api.ts`):

```ts
create(post: NewPost): Observable<Post> {
  return this.#http
    .post<unknown>(`${API}/posts`, toNewPostDto(post, new Date()))   // client → server shape
    .pipe(map((saved) => parsePosts([saved])[0]!));                 // server → client shape
}

remove(id: string): Observable<unknown> {
  return this.#http.delete(`${API}/posts/${id}`);
}
```

and the page waits for the answer, then reloads the resource (`src/app/posts/posts-page.ts`):

```ts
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
```

`firstValueFrom` ([Class 19](Class19-Observables.md)) turns the one-value observable into a
promise, so `await` works: `await firstValueFrom(this.api.create(...))`. While `saving()` is
true the buttons are disabled, which is `exhaustMap`'s idea applied to a button: a double click
does not save twice. The tests check the `POST` body, the `DELETE` URL, the reload after each,
and the error message when the server answers `500`.

### Server shape, client shape

The data in `server/db.json` is shaped by the server, and parts of it are inconvenient for the
app:

```json
{ "id": "2", "userId": 1, "title": "qui est esse", "likes": "100", "publishedAt": "2026-09-04T02:30:00.000Z" }
```

- the id is a string, but `userId`, which points to an id, is a number (json-server's rules,
  above);
- `likes` is stored as **text**. Sort the posts by it as they arrive and "most liked first"
  gives 7, 12, 100, because `"7" > "12" > "100"` when compared character by character;
- `publishedAt` is text too: JSON has no date type, so every date arrives as a string;
- a user's city and company are nested objects (`address.city`, `company.name`) whose other
  fields the app never uses;
- JSONPlaceholder, the public alternative, sends numbers for every id, and has no `likes` or
  `publishedAt` at all.

So the solution has **two sets of types**. The server's shapes, the **DTOs** (data transfer
objects), describe what arrives (`src/app/users/user-dto.ts`). The **client model** describes
what the components want (`src/app/users/user.ts`):

| Server (`PostDto`) | Client (`Post`) |
|---|---|
| `id: string \| number` | `id: string` |
| `userId: string \| number` | `userId: string` |
| `likes?: string \| number` | `likes: number` (0 if missing) |
| `publishedAt?: string` | `publishedAt: Date \| null` |

| Server (`UserDto`) | Client (`User`) |
|---|---|
| `username: "Bret"` | `handle: "@Bret"` |
| `address: { city }` | `city` |
| `company: { name }` | `company` |

Between them sit plain functions, one per direction (Lecture 06's pure functions):

```ts
export function toPost(dto: PostDto): Post {
  const likes = Number(dto.likes ?? 0);
  const publishedAt = dto.publishedAt === undefined ? null : new Date(dto.publishedAt);
  return {
    id: String(dto.id),
    userId: String(dto.userId),
    title: dto.title,
    body: dto.body,
    likes: Number.isFinite(likes) ? likes : 0,
    publishedAt: publishedAt !== null && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
  };
}

export function toNewPostDto(post: NewPost, now: Date): NewPostDto {
  return {
    userId: Number(post.userId),      // a number, or json-server's ?userId= filter will not find it
    title: post.title,
    body: post.body,
    likes: '0',                       // the database's convention: likes as text
    publishedAt: now.toISOString(),
  };
}
```

`parseUser`, `parseUsers` and `parsePosts` check the shape first, then call these. The same
functions are used everywhere data crosses the border: in `map(parseUsers)` after
`HttpClient.get`, as `parse` in both `httpResource`s, and in both directions in
`PostApi.create`. **Components never see a DTO.** If the server changes, only `user-dto.ts`
changes. Switching `API` to JSONPlaceholder changes nothing else.

Why are the client's ids strings and not numbers? Because an id is a label, not a quantity: you
compare it and put it in URLs, but you never add two ids together. And because the server
decides what ids look like. json-server 1.x gives every new post a random id such as
`"9KyEDuprbJw"`, and ignores any id you send (we checked), so `Number(id)` would be `NaN` for
every post created in class. `String(dto.id)` works for json-server and JSONPlaceholder alike.

The mapping makes the page simpler too. With real numbers and dates, "most liked first" and
"newest first" are one-line sorts in a `computed` (`src/app/posts/posts-page.ts`), and the
template formats the date with the `date` pipe:

```ts
protected readonly sorted = computed(() => {
  const posts = this.posts.hasValue() ? [...this.posts.value()] : [];
  return this.order() === 'likes'
    ? posts.sort((a, b) => b.likes - a.likes)
    : posts.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
});
```

Because the mappers are pure functions, they are tested without Angular at all
(`src/app/users/user-dto.spec.ts`):
- a user is flattened;
- JSONPlaceholder's numeric ids give the same client model;
- `"100"` becomes `100`, and the ISO text becomes a `Date`;
- missing fields get defaults;
- a new post maps back to the server's shape;
- data in the wrong shape is rejected with a clear error.

The page test then checks that "most liked first" really gives 100, 12, 7.

### Query parameters

The jokes service (`src/app/jokes/joke-api.ts`) sends `?query=…` with `HttpParams` instead of
gluing strings:

```ts
search(query: string): Observable<Joke[]> {
  const params = new HttpParams().set('query', query);
  return this.#http
    .get<SearchResponse>(`${JOKES_API}/search`, { params })
    .pipe(map((response) => response.result.filter(isClean).slice(0, MAX_RESULTS)));
}
```

This is Lecture 05's `URLSearchParams` advice again
([Query strings](../../Lecture05/Materials/Class10-WebapiFetch.md#query-strings-use-url-and-urlsearchparams)):
`fish & chips` gets encoded correctly. A plain object works too: `{ params: { query } }`.

### Interceptors — auth headers, error handling

An **interceptor** is a function that sees **every** request `HttpClient` sends and every
response that comes back. It sits between your code and the backend, like a middleman:

```
your code → interceptor 1 → interceptor 2 → backend (fetch) → server
          ←               ←               ←                  ←
```

Typical uses: add an `Authorization` header to every request, log or time requests, turn
certain errors into a redirect to the login page, or show a global "loading" indicator. The
solution does the last one. `src/app/shared/busy.ts`:

```ts
/** How many HTTP requests are running right now. */
@Service()
export class Busy {
  readonly #running = signal(0);
  readonly running = this.#running.asReadonly();
  readonly busy = computed(() => this.#running() > 0);

  started(): void {
    this.#running.update((n) => n + 1);
  }

  finished(): void {
    this.#running.update((n) => n - 1);
  }
}

/**
 * An interceptor sees every request HttpClient sends, and every response it gets back.
 * finalize runs when the request completes, fails, or is cancelled (unsubscribed), so the
 * counter goes back down in all three cases — including requests a switchMap threw away.
 */
export const busyInterceptor: HttpInterceptorFn = (request, next) => {
  const busy = inject(Busy);
  busy.started();
  return next(request).pipe(finalize(() => busy.finished()));
};
```

How to read it:

- An `HttpInterceptorFn` gets the `request` and `next`, a function that passes the request on
  to the next interceptor (or the backend). It **must** return what `next` returns, an
  observable of the response, possibly with operators added.
- `inject()` works inside it, because Angular calls interceptors in an injection context, just
  like the functional guards in [Class 18](../../Lecture09/Materials/Class18-Routing.md#functional-guards-with-inject).
- The state is a signal in a service, the [Class 17](../../Lecture09/Materials/Class17-ServicesDI.md#5-state-in-a-service-slide-7)
  pattern: a private writable signal, a public read-only view, and a `computed`.
- `finalize` (Class 19, [section 9](Class19-Observables.md#9-errors-and-completion-slide-11))
  is the important choice. If the counter went down in a `tap` on success, a failed request
  would never decrease it, and the header would say "1 request(s) running…" forever. `finalize`
  runs on completion, on error **and** on unsubscribe.

The test proves the third case, the one that is easy to forget:

```ts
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
```

Two subscriptions, two requests (cold!). Unsubscribing from the first one cancels it
(`cancelled` is `true`) and `finalize` brings the counter down. The root component shows the
counter in the header: `{{ busy.running() }} request(s) running…`.

Interceptors run in the order they are listed in `withInterceptors([...])`: with `[a, b]`, `a`
sees the request first (checked with a temporary test). An interceptor that adds a header has
to make a **copy** of the request, because `HttpRequest` objects are immutable:

```ts
// Not in the solution: the usual shape of an auth interceptor
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(Session).token();
  return next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request);
};
```

Older code writes interceptors as classes that implement `HttpInterceptor`, registered with
`withInterceptorsFromDi()` and the `HTTP_INTERCEPTORS` token. The type definitions now say to
prefer `withInterceptors` and functional interceptors, "as support for DI-provided interceptors
may be phased out in a later release".

---

## 3. Subscribing safely (slide 5)

### Forgotten subscriptions leak

A subscription lives until the observable completes, errors, or somebody unsubscribes. An HTTP
request completes by itself, but many observables never complete: `Router.events`,
`valueChanges`, a `Subject` in a service, `interval`. If a component subscribes to one of them
and is then destroyed, **the subscription keeps running**. The callback still runs, still holds
a reference to the component (so the component's memory is never freed), and still does
whatever it did, such as updating a signal nobody shows or sending a request nobody waits for.

This was checked with a temporary test. A component subscribes to a `Subject` in its
constructor, the component is destroyed, and then the subject emits again:

```ts
constructor() {
  this.source.subscribe((n) => this.received.push(n));                       // leaks
  this.source.pipe(takeUntilDestroyed()).subscribe((n) => this.safe.push(n)); // cleaned up
}
// after next(1), destroy(), next(2):  received = [1, 2]   safe = [1]
```

The destroyed component still received `2`. Every time the user opens that page, one more
subscription piles up. That is a **memory leak**, and in practice it shows up as "the handler
runs twice, then three times…".

Class 19 showed the plain RxJS fix, `unsubscribe()`
([Why unsubscribing matters](Class19-Observables.md#a-subscription-call-unsubscribe)). In a component
you would have to remember to do it in `ngOnDestroy`. Angular has three tools that do it for you.

### The `async` pipe

The oldest one is a template pipe ([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#6-pipes-slide-8)).
`value$ | async` subscribes when the template is created, gives the template the latest value,
and unsubscribes when the component is destroyed:

```ts
// Not in the solution: the async pipe on a Subject
@Component({
  imports: [AsyncPipe],
  template: `@if (value$ | async; as v) {<p>{{ v }}</p>} @else {<p>nothing</p>}`,
})
class AsyncHost {
  readonly source = new Subject<string>();
  readonly value$ = this.source.pipe(finalize(() => log.push('async-unsub')));
}
```

Checked with a temporary test: before the subject emits, the pipe gives `null` and the page
shows "nothing"; after `next('hello')` it shows "hello"; and destroying the component runs the
`finalize`, so the pipe unsubscribed. The `$` at the end of `value$` is a naming convention for
observables, nothing more.

`AsyncPipe` must be listed in the component's `imports`. Do not import all of `CommonModule`
for it.

The `async` pipe is fine and you will see it everywhere. Its weaknesses:

- The value only exists **in the template**. A `computed` in the class cannot use it.
- Before the first value it gives `null`, so every use has to handle `null`.
- Using the same observable twice in a template (`(users$ | async)?.length` and
  `@for (u of users$ | async …)`) subscribes twice, and for `HttpClient` that means **two
  requests**.
- Never write `api.getUsers() | async`. A method call in a template runs on every check of the
  template, and each call creates a **new** observable, so the pipe drops the old subscription
  and subscribes again. A temporary test rendered such a template three times and counted three
  subscriptions. With `HttpClient`, each one is a new request.

In new code, `toSignal` (section 4) does the same job and has none of these problems.

### `takeUntilDestroyed()`

When you really must subscribe in code, for a side effect rather than a value to display, end
the subscription with `takeUntilDestroyed()` from `@angular/core/rxjs-interop`:

```ts
// Not in the solution: logging every finished navigation
export class NavLogger {
  constructor() {
    inject(Router).events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(),
    ).subscribe((e) => console.log('navigated to', e.url));
  }
}
```

It completes the observable when the component (or directive, or service) that created it is
destroyed. It finds out *which* component that is through dependency injection, so it needs an
**injection context**: a constructor or a field initializer, exactly like `inject()`
([Where `inject()` works](../../Lecture09/Materials/Class17-ServicesDI.md#where-inject-works)).
Call it inside a method, say a click handler, and you get the familiar error (checked):

```
NG0203: takeUntilDestroyed() can only be used within an injection context such as a constructor,
a factory function, a field initializer, or a function used with `runInInjectionContext`.
```

Outside an injection context, inject a `DestroyRef` in a field and pass it in:

```ts
private readonly destroyRef = inject(DestroyRef);

protected start(): void {
  interval(1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(/* ... */);
}
```

Put `takeUntilDestroyed()` **last** in the `pipe`, just before `subscribe`. An operator after it,
such as a `switchMap`, could start an inner observable that `takeUntilDestroyed` never sees.

### Avoid `subscribe()` inside components

The slide's advice is stronger than "unsubscribe properly": in a component, try not to call
`subscribe()` at all. The typical subscribe-in-a-component code looks like this:

```ts
// Don't: subscribe, copy into a field, forget about errors and cleanup
users: User[] = [];
ngOnInit() {
  this.api.getUsers().subscribe((u) => (this.users = u));
}
```

It copies the value into a plain field (which a zoneless, OnPush app does not notice: this is the
"Loading…" bug from [Class 16](../../Lecture08/Materials/Class16-Signals.md#7-change-detection-in-2026-slide-9)),
has no loading or error state, and needs cleanup for anything that does not complete. The
solution's components contain **no** `subscribe()` call at all. Values come in through
`toSignal` (section 4) or a resource (section 5), and both of those clean up after themselves.
The only `subscribe()` calls in the project are in the tests.

---

## 4. Signals and observables (slide 6)

### Values now → signals; events over time → observables

Class 19 compared the two in a table
([Signals and observables](Class19-Observables.md#signals-and-observables-values-now-vs-events-over-time)).
The short version:

- A **signal** answers "what is the value **now**?". It always has a value, you read it
  synchronously, and templates, `computed` and `effect` track it for you.
- An **observable** answers "what **happened**, and when?". It is about the events, their
  timing and their order: debounce, cancel, retry, combine.

Most things in a component are **state**: the current user, the selected id, the list of
results. Those are signals. A few things are about **time**: keystrokes you want to debounce,
requests you want to cancel when a newer one starts. Those are observables. Because both kinds
show up in the same component, Angular provides two converters in `@angular/core/rxjs-interop`.

### `toSignal()` — an observable as a signal

`toSignal(obs$)` subscribes to the observable **immediately** and returns a signal that always
holds the latest value it emitted. This is the solution's `UsersPage`
(`src/app/users/users-page.ts`), exercise 4:

```ts
// Exercise 4: an observable from a service, shown through a signal.
// toSignal subscribes at once (it needs an injection context, so it sits in a field initializer)
// and unsubscribes when the component is destroyed. No subscribe(), no ngOnDestroy.
export class UsersPage {
  private readonly api = inject(UserApi);

  // startWith gives the stream a value at once, so requireSync is safe and the signal is never
  // undefined: loading → loaded | error.
  protected readonly users = toSignal(this.api.getUsers().pipe(toLoadState()), { requireSync: true });
}
```

What `toSignal` takes care of:

- **Subscribing** happens when the field is initialized, so the request is sent when the page
  opens.
- **Unsubscribing** happens when the injection context is destroyed, which for a field of a
  component means when the component is destroyed. If the user leaves the page while the
  request is still running, the request is cancelled.
- **The injection context** is required, for the same reason as `takeUntilDestroyed`: it needs
  to know whose destruction to wait for. Called inside a method, it fails with `NG0203:
  toSignal() can only be used within an injection context…` (checked). Outside one, pass
  `{ injector }`.

#### What is the value before the first emission?

An observable may not have a value yet; a signal must always have one. `toSignal` has three
ways to bridge that gap, and the **type** of the signal follows from the choice:

| Call | Type of the signal | Before the first value |
|---|---|---|
| `toSignal(obs$)` | `Signal<T \| undefined>` | `undefined` |
| `toSignal(obs$, { initialValue: x })` | `Signal<T \| typeof x>` | `x` |
| `toSignal(obs$, { requireSync: true })` | `Signal<T>` | there is no "before" |

`requireSync: true` is a promise that the observable emits **synchronously**, during
`subscribe`. An HTTP request cannot do that, but `getUsers().pipe(toLoadState())` can, because
`toLoadState` ends with `startWith({ status: 'loading' })`, which emits its value immediately.
So the signal's type is exactly `LoadState<User[]>`, with no `undefined` in it. If the
observable does *not* emit synchronously, the promise is broken and Angular throws (checked):

```
NG0601: `toSignal()` called with `requireSync` but `Observable` did not emit synchronously.
```

The RxJS search page (section 6) uses the other option, `initialValue: { status: 'idle' }`,
because its stream starts with a debounce and has nothing to say for the first 300 ms.

#### The custom operator: `toLoadState()`

The page needs to show three states. Instead of three signals (`loading`, `error`, `data`), the
solution turns the request into **one** stream of states. `src/app/shared/load-state.ts`:

```ts
/** The three things a request can be: still loading, done, or failed. */
export type LoadState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly value: T }
  | { readonly status: 'error'; readonly message: string };

/**
 * An operator is just a function from one observable to another (Lecture 06's pipe, again).
 * This one turns "a request that may fail" into "a stream of states that never fails":
 * loading first, then either the value or an error message.
 */
export function toLoadState<T>(): OperatorFunction<T, LoadState<T>> {
  return (source: Observable<T>) =>
    source.pipe(
      map((value): LoadState<T> => ({ status: 'loaded', value })),
      catchError((error: unknown) => of<LoadState<T>>({ status: 'error', message: describeError(error) })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
}
```

Two ideas from Lecture 06 meet here:

- An **operator is a function** that takes an observable and returns an observable, so you can
  write your own by composing existing ones. That is function composition, from
  [Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#7-functional-techniques-agenda).
  `toLoadState()` is a higher-order function: it returns the operator.
- `LoadState<T>` is a **discriminated union**: one `status` field decides which other fields
  exist. An `error` state has a `message` and no `value`; a `loaded` state has a `value` and no
  `message`. The impossible combinations ("loading, but also has an error") cannot even be
  written.

Read the three operators in the order the values flow: `map` wraps a successful value,
`catchError` replaces an error with an error *state* (so the stream completes normally instead
of failing), and `startWith` puts `loading` in front of everything.

#### `@let` and `@switch` narrow the union

The template (`users-page.html`) switches on the status:

```html
@let state = users();
@switch (state.status) {
  @case ('loading') {
    <p role="status">Loading users…</p>
  }
  @case ('error') {
    <p role="alert" class="error">{{ state.message }}</p>
  }
  @case ('loaded') {
    <table>
      ...
        @for (user of state.value; track user.id) { ... }
    </table>
  }
}
```

`@let` ([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#let)) reads the
signal once and gives the value a name. Inside `@case ('error')`, the template type checker
knows `state` is the error variant, so `state.message` compiles; inside `@case ('loaded')`,
`state.value` compiles. Writing `state.value` in the error case would be a compile error. This
**narrowing** works the same way as an `if (state.status === 'error')` in TypeScript, and it is
why the code reads `users()` into a local first: narrowing applies to a variable, not to a
function call that could return something different the next time.

The tests check both outcomes: "loading", then a table sorted by name; and for a 500 response,
the alert "The server had a problem…" with the details in `console.error`.

### `toObservable()` — a signal as an observable

The opposite direction: `toObservable(sig)` returns an observable that emits the signal's value,
and then each new value. You need it when a signal has to go through RxJS operators, and the
search box is the standard case: what the user typed is a signal (it is state), but "wait for a
pause" is an operator (it is about time).

Two details of its timing matter, and both are stated in its documentation and checked with a
temporary test:

- It emits **asynchronously**. `toObservable` uses an `effect` underneath, and effects run
  later, not at the moment the signal is set. Immediately after `subscribe`, nothing has been
  emitted; the current value arrives when the effect runs.
- If the signal is set several times **before** the effect runs, only the **last** value is
  emitted. Setting `1`, `2`, `3` in a row produced one emission: `3`.

The second point is the signal philosophy from Class 19: state, not events. If every single
change matters to you (every click, for example), a signal is the wrong source. Use the event
itself.

`toObservable` needs an injection context too (`NG0203` otherwise, checked), or an
`{ injector }` option, because it creates an effect.

> **Which way to convert?** Data that arrives as an observable (HTTP, router, `valueChanges`)
> and that the template shows: `toSignal`. A signal that must go through time-based operators:
> `toObservable`, then the operators, then usually `toSignal` again at the end. The search box
> in section 6 does exactly that round trip.

---

## 5. Resources (slide 7)

Exercise 4 needed a service method, an observable, a custom operator, `toSignal` and a
discriminated union just to show one list with loading and error states. And it loads the list
**once**: if the page depended on a selected user id, you would also need `toObservable(id)`
and `switchMap` to load again on every change and cancel the old request. This "load something
that depends on a signal" job is so common that Angular 22 has a dedicated tool for it, the
**resource**. [Class 18](../../Lecture09/Materials/Class18-Routing.md#loading-the-data-for-the-id)
promised it: "the `id` input in, a signal of the loaded data out".

### Three functions, one idea

All three are stable APIs in Angular 22 (`@publicApi 22.0`):

| Function | From | The loader returns | Use when |
|---|---|---|---|
| `resource({ params, loader })` | `@angular/core` | a **promise** | you have an `async` function (e.g. `fetch`) |
| `rxResource({ params, stream })` | `@angular/core/rxjs-interop` | an **observable** | you have a service method that returns an observable |
| `httpResource(() => url)` | `@angular/common/http` | — (it is an HTTP request) | you just want JSON from a URL |

The idea is the same in all three. A **params** function reads signals and says *what* to
load. A **loader** says *how*. The resource watches the params, like a `computed` does, and
whenever they change it loads again, cancelling a load that is still running:

```ts
// Not in the solution: resource with a promise loader
const user = resource({
  params: () => this.id(),                    // re-runs when id changes
  loader: async ({ params: id, abortSignal }) => {
    const response = await fetch(`${API}/users/${id}`, { signal: abortSignal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as User;
  },
});
```

The loader receives an `abortSignal`, and a temporary test checked that it is aborted when the
params change while the loader is still running. That is Lecture 05's exercise
[6.7 — Only the latest search counts](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#67--only-the-latest-search-counts),
where you kept one `AbortController` and aborted the previous search by hand. The resource
does the bookkeeping; you only pass the signal on to `fetch`.

`rxResource` is the same with `stream` instead of `loader`:

```ts
// Not in the solution: rxResource reusing a service method that returns an observable
protected readonly users = rxResource({
  params: () => this.page(),
  stream: ({ params: page }) => this.api.getUsersPage(page),
});
```

When the params change, `rxResource` unsubscribes from the previous observable, so an
`HttpClient` request is cancelled (checked with a temporary test; this is `switchMap` built in).
If the observable emits several values, the resource's value follows each of them.

### `value()`, `isLoading()`, `error()`, `status()`

Whatever function created it, a resource is a bundle of signals:

| Signal | Meaning |
|---|---|
| `value()` | the loaded value (or the `defaultValue`, or `undefined`) |
| `hasValue()` | is there a usable value right now? |
| `isLoading()` | `true` while loading **or reloading** |
| `error()` | the error, in the `error` state; otherwise `undefined` |
| `status()` | one of six strings, below |

The six statuses:

| `status()` | What is happening | `value()` |
|---|---|---|
| `'idle'` | params returned `undefined`: nothing to load | the default value (`undefined` if none) |
| `'loading'` | loading for new params | the default value |
| `'reloading'` | `reload()` was called; loading again for the **same** params | the **previous** value |
| `'resolved'` | loaded successfully | the loaded value |
| `'error'` | the loader failed | **throws** |
| `'local'` | your code called `set()` or `update()` on the resource | what you set |

The row to remember is `'error'`: **reading `value()` in the error state throws**. A template
that just writes `{{ user.value().name }}` breaks the whole page as soon as one request fails.
Check `error()` or `hasValue()` before you read `value()`, which is what the solution's
template does.

Two smaller points:

- **Idle via `undefined`.** If the params function returns `undefined`, the resource does not
  load and its status is `idle`. This is how you say "nothing selected yet" or "query too
  short", with no `if` around the resource.
- **A resource is writable.** `set()` changes its value locally (status `'local'`, checked).
  That is useful for showing an edited value straight away, before the server confirms it.

### `httpResource` — an HTTP request as a resource

`httpResource` is the shortest of the three: the function returns a URL, or a request object,
and the resource does the rest through `HttpClient`, so interceptors apply as usual. This is
exercise 5, `src/app/posts/posts-page.ts`:

```ts
export class PostsPage {
  protected readonly ids = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  protected readonly userId = signal<string | undefined>('1');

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

  protected choose(value: string): void {
    this.userId.set(value === '' ? undefined : value);
  }
  // … plus add() and remove() for exercise 5.7, shown in "A backend of your own" above
}
```

Compare it with exercise 4: no service method, no observable, no operator, no `toSignal`, no
union type. Both resources read `userId()`, so choosing another user in the `<select>` loads
both again. That is the whole "reload when its parameters change" mechanism: it is the same
dependency tracking as `computed` ([Class 16](../../Lecture08/Materials/Class16-Signals.md#3-computed-slide-5)).

- The **string form** (`user`) is enough for a plain `GET`.
- The **request object form** (`posts`) takes `url`, `params`, and also `method`, `headers`
  and `body`. `params: { userId: id }` becomes `?userId=1`; the test expects exactly
  `${API}/posts?userId=1`.
- `{ defaultValue: [] }` makes `value()` an empty array instead of `undefined` while nothing
  has loaded, so the template can call `.length` safely.
- `{ parse: parsePosts }` receives the raw JSON as `unknown` and returns the client model. The
  resource's type comes from it (`Post[]`), so no `<Post[]>` is needed, and if `parse` throws,
  the resource goes to the `error` state, as it would for a failed request.

`httpResource` adds three HTTP-specific signals to the resource: `statusCode()`, `headers()`
and `progress()`. The template uses the first one:

```html
@if (user.isLoading()) {
  <p role="status">Loading the user…</p>
} @else if (user.error()) {
  <p role="alert" class="error">User {{ userId() }} could not be loaded ({{ user.statusCode() }}).</p>
} @else if (user.hasValue()) {
  <h3>{{ user.value().name }} <small>{{ user.value().handle }}, {{ user.value().city }}</small></h3>
}

@if (posts.isLoading()) {
  <p role="status">Loading posts…</p>
} @else if (posts.error()) {
  <p role="alert" class="error">The posts could not be loaded.</p>
} @else if (sorted().length === 0) {
  <p>No posts.</p>
} @else {
  <ol class="posts"> @for (post of sorted(); track post.id) { <li>…</li> } </ol>
}
```

This is the four-state page from Lecture 05
([Loading, error and empty states](../../Lecture05/Materials/Class10-WebapiFetch.md#loading-error-and-empty-states)),
with no `try`/`catch` and no `status.textContent = …`. The order of the branches matters:
`error()` is checked before `value()` is read, so the throwing case is never reached.

User 11 is the interesting one. The data has ten users: `/users/11` answers **404** and
`/posts?userId=11` answers `[]`. So the page shows *both* an error ("User 11 could not be loaded
(404).") and an empty state ("No posts."). They are different situations, and the page treats
them differently; the second test checks exactly that.

### `reload()`, and cancelling

The **Reload** button calls `posts.reload()`. The fourth test checks that the status becomes
`'reloading'`, the request is sent again for the same user, and the new list appears. During
`'reloading'`, `value()` still returns the previous list (checked with a temporary test), so
you *could* keep showing the old posts while the new ones load. The solution's template does
not: `isLoading()` is `true` while reloading too, and it is checked first, so the list is
replaced by "Loading posts…". If you want to keep the old data visible, check `hasValue()`
first and show the loading indicator next to it.

The third test checks cancellation. It selects user 2 while the requests for user 1 are still
running:

```ts
choose(page, '2');
render(fixture);
expect([firstUser.cancelled, firstPosts.cancelled]).toEqual([true, true]);
```

Both old requests are cancelled. Without that, user 1's answer could arrive *after* user 2's and
overwrite it, the race from Lecture 05. Then it selects "(nobody)", and the status shows
`idle` and the page says "Choose a user.".

### Which one?

- Showing data from a URL that depends on signals: **`httpResource`**.
- You already have a service method that returns an observable: **`rxResource`**.
- Something that is not HTTP through `HttpClient` (a promise-based library, `fetch`, IndexedDB):
  **`resource`**.
- One request that does not depend on anything, or a stream with real timing logic (the search
  box): an observable and `toSignal` is still fine, as exercise 4 and section 6 show.

Resources are for **reading**. Saving (`post`, `put`, `delete`) is something the user does once,
on a click, so it stays a method in a service that returns an observable (or a promise, via
`firstValueFrom`, Class 19).

---

## 6. A search box (slide 8)

The search box is the classic observable example, and you have built it before without
observables: Lecture 05's Chuck Norris search
([4.3 — Search](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#43--search) and
[4.6 — The page](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#46--the-page)).
Exercise 6 asks for it with these requirements:

- wait until the user **stops typing** (300 ms) before searching;
- do not search again for the same query, and `"abc "` is the same as `"abc"`;
- do not send queries shorter than **3 characters**: the API answers `400 Bad Request` for them
  (Lecture 05). Tell the user to keep typing instead;
- **cancel** an outdated request when a newer query starts;
- show loading, error, empty and results, and keep working after an error.

The solution builds it twice, once with RxJS and once with signals only, and the same component
test runs against both pages.

### keystrokes → `debounceTime` → `distinctUntilChanged` → `switchMap(request)`

The RxJS version puts the whole pipeline in a plain function, so that it can be tested without
a component. `src/app/jokes/search-pipeline.ts`:

```ts
/** What the page shows: nothing yet, a query that is too short, or a search's state. */
export type SearchState<T> = { readonly status: 'idle' } | { readonly status: 'too-short' } | LoadState<T>;

export function searchPipeline<T>(
  queries: Observable<string>,
  search: (query: string) => Observable<T>,
  options: { wait: number; minLength: number },
): Observable<SearchState<T>> {
  return queries.pipe(
    debounceTime(options.wait),
    map((query) => query.trim()),
    distinctUntilChanged(),
    switchMap((query): Observable<SearchState<T>> => {
      if (query === '') return of({ status: 'idle' });
      if (query.length < options.minLength) return of({ status: 'too-short' });
      return search(query).pipe(toLoadState());
    }),
  );
}
```

Each operator does one job, and the order matters:

1. **`debounceTime(300)`** waits until no new value has arrived for 300 ms, then passes on the
   **last** one. Typing `c`, `co`, `com`, `comp` quickly gives one value: `comp`.
2. **`map(trim)`** comes *before* `distinctUntilChanged`, so `"abc "` and `"abc"` are equal.
   Swap the two and the trailing space counts as a new query.
3. **`distinctUntilChanged()`** drops a value equal to the previous one. Typing `abc`, then a
   space, then deleting it, sends nothing new.
4. **`switchMap`** starts a search for each query and, when a newer query arrives,
   **unsubscribes** from the previous search. For `HttpClient` that cancels the request
   (section 2). The short-query rule lives here too: it returns a state instead of a request,
   so the API never sees the 400.

Why `switchMap` and not one of the other three? Class 19
([section 6](Class19-Observables.md#6-higher-order-mapping-slide-8)) compared them on the same
input. For a search box: `mergeMap` keeps all the searches running and shows whichever answer
arrives last, which can be the wrong one; `concatMap` waits for each old search to finish before
starting the new one, which makes typing feel slower and slower; `exhaustMap` *ignores* new
queries while a search is running, so the final query may never be sent. Only `switchMap`
matches "only the latest search counts". The small search lab in [`Demos/`](Demos) lets you
switch between the four against a slow fake server and watch the difference.

The component (`src/app/jokes/search-rx.ts`) connects the pipeline to signals at both ends:

```ts
// Exercise 6, the RxJS way: signal → observable → operators → signal.
export class SearchRx {
  private readonly api = inject(JokeApi);
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly query = signal('');

  protected readonly results = toSignal(
    searchPipeline(toObservable(this.query), (q) => this.api.search(q), { wait: 300, minLength: MIN_QUERY_LENGTH }),
    { initialValue: { status: 'idle' } as SearchState<Joke[]> },
  );
}
```

The text box writes into a signal, `query`. That is the state, and the input shows it with
`[value]="query()"`. `toObservable` turns it into a stream, the pipeline does the timing, and
`toSignal` turns the result back into state for the template, which uses the same `@let` +
`@switch` pattern as the users page, with two more cases (`idle`, `too-short`). Because
`toObservable` only emits the latest value of the signal (section 4), very fast keystrokes may
already be merged before `debounceTime` sees them. For a debounce that makes no difference.

### Testing time: marble diagrams

A test that types and then really waits 300 ms is slow and fragile. Because `searchPipeline` is a
plain function that takes an observable, it can be tested on the `TestScheduler`'s virtual clock
with **marble diagrams** (Class 19,
[section 5](Class19-Observables.md#5-operators-slide-7)). From `src/app/jokes/search.spec.ts`
(each character is one virtual millisecond, and `wait` is 10 here):

```ts
it('waits for a pause, then searches once', () => {
  scheduler().run(({ cold, hot, expectObservable }) => {
    const typed = hot('a-b-c', { a: 'c', b: 'co', c: 'com' });
    const search = () => cold('---r|', { r: ['joke'] });
    expectObservable(searchPipeline(typed, search, options)).toBe('14ms L--R', {
      L: { status: 'loading' },
      R: { status: 'loaded', value: ['joke'] },
    });
  });
});
```

The user types at 0, 2 and 4 ms. The debounce waits until 10 ms after the last keystroke, so at
14 ms one search starts and the page shows `loading`. The fake search answers 3 ms later, at
17 ms. There is one search, not three.

The cancellation test is the important one:

```ts
it('a new query cancels the running search (switchMap)', () => {
  scheduler().run(({ hot, cold, expectObservable, expectSubscriptions }) => {
    const typed = hot('a 15ms b', { a: 'cat', b: 'dog' });
    const slow = cold('20ms r|', { r: ['cat joke'] });
    const fast = cold('--r|', { r: ['dog joke'] });
    const search = (q: string) => (q === 'cat' ? slow : fast);
    expectObservable(searchPipeline(typed, search, options)).toBe('10ms L 15ms L-R', {
      L: { status: 'loading' },
      R: { status: 'loaded', value: ['dog joke'] },
    });
    expectSubscriptions(slow.subscriptions).toBe('10ms ^ 15ms !');   // unsubscribed: cancelled
  });
});
```

The `cat` search is slow, so its answer would arrive *after* the `dog` answer. `expectObservable`
shows that the `cat` joke never reaches the page, and `expectSubscriptions` shows *why*: the slow
search was subscribed at 10 ms (`^`) and unsubscribed at 26 ms (`!`), when `dog` came through the
debounce. In Lecture 05 terms, the stale request was aborted.

The other two marble tests check the short query (`too-short`, no search) and the error case
(section 7).

### The same with a debounced signal and `httpResource`

The second version has no RxJS at all. `src/app/jokes/search-signals.ts`:

```ts
// Exercise 6, the signals way: the same box with no RxJS in sight.
//   query → debounced(…, 300) → httpResource → computed
export class SearchSignals {
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly query = signal('');

  // While the user is typing, value() keeps the last settled query.
  private readonly settled = debounced(() => this.query().trim(), 300);
  protected readonly settledQuery = computed(() => this.settled.value());

  protected readonly search = httpResource<SearchResponse>(() => {
    const query = this.settledQuery();
    return query.length < MIN_QUERY_LENGTH ? undefined : { url: `${JOKES_API}/search`, params: { query } };
  });

  protected readonly jokes = computed(() =>
    this.search.hasValue() ? this.search.value().result.filter(isClean).slice(0, MAX_RESULTS) : [],
  );
}
```

Each RxJS operator has a counterpart:

| RxJS version | Signals version |
|---|---|
| `toObservable(query)` | `query` is already a signal |
| `debounceTime(300)` | `debounced(…, 300)` |
| `map(trim)` | `.trim()` inside the `debounced` source |
| `distinctUntilChanged()` | signal equality: `settledQuery` is a `computed`, and a computed whose new value equals the old one does not notify ([Class 16](../../Lecture08/Materials/Class16-Signals.md#3-computed-slide-5)) |
| `switchMap(search)` | `httpResource`, which cancels the running request when its request changes |
| `query.length < 3 → too-short` | return `undefined`: the resource is idle |
| `toLoadState()` + `toSignal` | the resource's own `isLoading()`, `error()`, `value()` |

**`debounced(source, wait)`** is new in Angular 22 and marked **experimental** (`@experimental
22.0`), so its details may still change. It returns a `Resource`, not a plain signal. While the
user is typing, its `status()` is `'loading'`, but its `value()` still returns the **previous
settled** value. For a source that changes from `a` to `ab` to `abc`, the status/value pairs go
`resolved:a`, `loading:a`, `loading:a`, `resolved:abc`. That is why the search does not flicker
or fire while the user types: `settledQuery` only changes when the typing stops.

Did the "same query" rule survive the translation? A temporary test typed `abc`, waited, got
the answer, then typed `abc ` and waited again. On **both** pages the second query sent no
request. On the RxJS page `distinctUntilChanged` dropped it; on the signals page `settledQuery`
recomputed to the same string, so the resource never saw a change.

The component test in `search.spec.ts` runs the same steps against **both** pages: type `c`,
`co`, `com`, `comp` with 20 ms between them; check that **no** request has been sent yet; wait
400 ms; check that exactly **one** request was sent, with `query=comp`; answer with one clean
and one explicit joke; check that only the clean one is shown. Both pages pass.

### Loading, error and empty states (Lecture 05)

Both versions show the same five states: "Type at least 3 letters." (idle), "Keep typing"
(too short), "Searching…", an error, "No jokes found." (empty), or the list. "No jokes found" is
*not* an error: the request worked and the answer was an empty array. Lecture 05 made the same
distinction.

### Which version is better?

For this box, the signals version is shorter, has no subscriptions to think about, and needs no
`toObservable`/`toSignal` round trip. The RxJS version is easier to test precisely (the marble
tests check timing and cancellation to the millisecond), and RxJS has many more tools if the
requirements grow: retry with backoff, combining several inputs, rate limiting. Both are good
answers. What matters is that you can read both, because you will meet both. And `debounced` is
still experimental, which is a fair reason to prefer the RxJS version in code that has to last.

---

## 7. Errors (slide 9)

Lecture 05 called network errors "exogenous by nature": the network and the server are outside
your control, so a failed request is not a bug, it is a normal outcome that the page must show.
Observables and resources handle that outcome differently.

### `catchError` inside the stream

An error **ends** an observable (Class 19,
[section 9](Class19-Observables.md#9-errors-and-completion-slide-11)). For a single request that
is fine, but for a search box it is fatal: if the error reaches the outer stream of keystrokes,
the stream is over, and the box ignores everything the user types from then on, without any
message.

That is why `catchError` sits **inside** `switchMap`, on the inner observable. In
`searchPipeline`, it is part of `toLoadState()`, applied to each `search(query)`:

```ts
switchMap((query) => {
  ...
  return search(query).pipe(toLoadState());   // catchError is in here
}),
```

A failed search becomes an `{ status: 'error', message }` **value**, the inner observable
completes normally, and the outer stream keeps going. The comment in `search-pipeline.ts` puts
it in two sentences: "A failed search becomes an error state, and the box keeps working. Placed
on the outer stream, one error would end it." The marble test checks it:

```ts
it('a failed search shows an error, and the box keeps working', () => {
  // ...
  const typed = hot('a 20ms b', { a: 'bad', b: 'good' });
  const search = (q: string): Observable<string[]> =>
    q === 'bad' ? throwError(() => ({ status: 500 })) : cold('r|', { r: ['joke'] });
  expectObservable(searchPipeline(typed, search, options)).toBe('10ms (LE) 17ms (LR)', {
    L: { status: 'loading' },
    E: { status: 'error', message: 'The server had a problem. Try again later.' },
    R: { status: 'loaded', value: ['joke'] },
  });
});
```

`bad` fails, the page shows the error, and `good`, typed afterwards, still works. Class 19
showed the same experiment with the `catchError` in the wrong place
([Where you put `catchError`…](Class19-Observables.md#where-you-put-catcherror-decides-whether-the-search-box-survives)).

There is a second reason to catch errors before they reach `toSignal`: if the observable behind
`toSignal` errors, **reading the signal throws** (checked: after `subject.error(new Error('boom'))`,
calling the signal throws `boom`). A template that reads it would fail to render. With
`toLoadState()`, the stream never errors, so the signal never throws.

### `error()` on a resource

A resource does not end when its loader fails. It goes into the `'error'` state, `error()` holds
the error, and a later change of params simply starts a new load. There is no `catchError` to
place. But, as section 5 said, `value()` **throws** in that state, so the template has to ask
first:

```html
@if (user.isLoading()) { … }
@else if (user.error()) { <p role="alert">User {{ userId() }} could not be loaded ({{ user.statusCode() }}).</p> }
@else if (user.hasValue()) { … user.value().name … }
```

For `httpResource`, the error is the same `HttpErrorResponse` that `HttpClient` produces, and
`statusCode()` gives the HTTP status (404 for user 11, in the test). For `resource`, it is
whatever the loader threw.

### A message for the user, details for the console

Both kinds of error end up in front of a human, and Lecture 05's rule still holds: **a human
sentence on the page, the technical details in the console.** The solution has one function for
it, in `src/app/shared/load-state.ts`:

```ts
/** A message for the user. The details belong in the console, not on the page. */
export function describeError(error: unknown): string {
  console.error(error);
  const status = (error as { status?: number }).status;
  if (status === 0) return 'Could not reach the server. Are you online?';
  if (status === 404) return 'Not found.';
  if (status !== undefined && status >= 500) return 'The server had a problem. Try again later.';
  return 'Something went wrong.';
}
```

- `error` is `unknown`, because anything can be thrown in JavaScript.
- `status === 0` is `HttpClient`'s way of saying "no response at all": offline, DNS failure,
  or a request blocked by CORS. The `HttpErrorResponse` message for it is
  `Http failure response for /y: 0 ` (checked), which means nothing to a user.
- 4xx and 5xx are different situations: 404 is "that thing does not exist", 5xx is "try again
  later". The user deserves to know which.
- `console.error(error)` keeps the full object for whoever opens DevTools. The users test checks
  both halves: the alert text and that `console.error` was called.

The messages go into the page with `{{ … }}` interpolation, which Angular escapes, the same
protection as `textContent` instead of `innerHTML` in Lecture 05.

Where should error handling live? In this app, the **component** decides what to show (through
`toLoadState` or `error()`), and the **interceptor** is the place for errors that need the same
reaction everywhere, for example a 401 that should send the user to the login page. The service
in between just passes errors on.

---

## 8. Common mistakes

1. **Writing an interceptor and not registering it.** An interceptor only runs if it is listed
   in `provideHttpClient(withInterceptors([...]))`. Without that, nothing fails; the
   interceptor simply never runs.
2. **Adding `withFetch()` in Angular 22.** It is deprecated and does nothing new: `fetch` is
   already the default.
3. **Calling a service method and expecting a request.** `HttpClient` observables are cold:
   `this.api.save(todo)` with no subscriber sends nothing.
4. **Subscribing twice by accident.** Two `async` pipes on the same `HttpClient` observable, or
   an `async` pipe plus a `subscribe()`, send two requests.
5. **`api.getUsers() | async` in a template.** A new observable on every check means a new
   request on every check. Put the observable (or better, a `toSignal`) in a field.
6. **`subscribe()` in a component without cleanup.** Observables that do not complete keep
   running after the component is gone. Use `toSignal`, the `async` pipe, or
   `takeUntilDestroyed()`.
7. **`takeUntilDestroyed()`, `toSignal()` or `toObservable()` in a method.** `NG0203`. Call
   them in a field initializer or the constructor, or pass a `DestroyRef` / `{ injector }`.
8. **`requireSync: true` on an observable that does not emit synchronously.** `NG0601` at run
   time. Use `startWith`, or `initialValue`.
9. **Trusting `get<T>`.** The type parameter is a promise to the compiler, not a check of the
   data. Validate what you depend on.
10. **Reading `value()` on a resource without checking `error()` or `hasValue()`.** In the
    error state it throws, and the page fails to render.
11. **Gluing query strings by hand.** Use `params` (in `HttpClient` or in `httpResource`'s
    request object), which encodes for you.
12. **`catchError` on the outer stream of a search box.** The first failed search ends the
    stream, and the box goes silent. Catch inside `switchMap`.
13. **`mergeMap` (or `concatMap`, `exhaustMap`) for a search.** Only `switchMap` cancels the
    outdated request; the others show stale results, lag, or drop the latest query.
14. **`distinctUntilChanged` before `trim`.** `"abc "` then counts as a new query.
15. **Counting running requests in `tap` instead of `finalize`.** Failed and cancelled requests
    never count down.
16. **Showing `error.message` to the user.** `Http failure response for …: 0` helps nobody. Put
    a sentence on the page and the error in the console.
17. **Using an observable for state.** A `BehaviorSubject` in a new service, or a `Subject` to
    hold "the selected id", is a signal written the long way.

---

## 9. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **`HttpClient`** | Angular's HTTP service; every method returns a cold observable | `UserApi`, `JokeApi` |
| **`provideHttpClient()`** | configures `HttpClient` for the whole app: interceptors and other features | `app.config.ts` |
| **Backend** | what actually sends the request; `fetch` by default in Angular 22 | `withXhr()` to switch back |
| **`HttpParams` / `params`** | query parameters, encoded for you | `JokeApi.search`, `posts` resource |
| **`HttpErrorResponse`** | the error for a failed request; `status` 0 means no response | `describeError` |
| **Interceptor** | a function that sees every request and response | `busyInterceptor` |
| **`HttpTestingController`** | a fake server for tests; `expectOne`, `flush`, `cancelled` | every `*.spec.ts` |
| **Cold observable** | does nothing until subscribed; each subscription runs again | "sends nothing until someone subscribes" |
| **`async` pipe** | subscribes in the template, unsubscribes on destroy | older code |
| **`takeUntilDestroyed()`** | completes an observable when the component is destroyed | side-effect subscriptions |
| **`DestroyRef`** | the injectable "this context is destroyed" hook | `takeUntilDestroyed(this.destroyRef)` |
| **`toSignal()`** | an observable as a signal; subscribes now, unsubscribes on destroy | `UsersPage`, `SearchRx` |
| **`requireSync` / `initialValue`** | what a `toSignal` signal holds before the first value | `UsersPage` / `SearchRx` |
| **`toObservable()`** | a signal as an observable; emits asynchronously, latest value only | `SearchRx` |
| **Custom operator** | a function from observable to observable | `toLoadState()` |
| **Discriminated union** | a type whose `status` field decides its other fields | `LoadState<T>`, `SearchState<T>` |
| **Narrowing** | the checker knows the variant inside `@case` | `@let state` + `@switch` |
| **Resource** | async data as signals: `value`, `status`, `error`, `isLoading` | `posts`, `user`, `search` |
| **`resource()` / `rxResource()`** | a resource with a promise / an observable loader | — |
| **`httpResource()`** | a resource for an HTTP request | `PostsPage`, `SearchSignals` |
| **Params / request function** | reads signals; the resource reloads when they change; `undefined` means idle | `() => userId()…` |
| **`reload()`** | load again with the same params; status `reloading` | the Reload button |
| **`debounced()`** | (experimental) a resource whose value changes after a pause | `SearchSignals` |
| **`debounceTime`** | emit the last value after a pause | `searchPipeline` |
| **`distinctUntilChanged`** | drop a value equal to the previous one | `searchPipeline` |
| **`switchMap`** | map to a new observable, cancelling the previous one | `searchPipeline` |
| **`catchError`** | turn an error into a value; placement decides whether the stream survives | `toLoadState()` |
| **`finalize`** | runs on complete, error or unsubscribe | `busyInterceptor` |
| **Marble diagram** | a test written as a timeline of characters | `search.spec.ts` |

---

## Further reading

- **Angular: HTTP client** — setup, requests, interceptors, testing —
  <https://angular.dev/guide/http>
- **Angular: Interceptors** — <https://angular.dev/guide/http/interceptors>
- **Angular: Testing HTTP requests** — `HttpTestingController` —
  <https://angular.dev/guide/http/testing>
- **Angular: RxJS interop** — `toSignal`, `toObservable` —
  <https://angular.dev/ecosystem/rxjs-interop>
- **Angular: Unsubscribing with `takeUntilDestroyed`** —
  <https://angular.dev/ecosystem/rxjs-interop/take-until-destroyed>
- **Angular: Async reactivity with resources** — <https://angular.dev/guide/signals/resource>
- **Angular: Reactive data fetching with `httpResource`** —
  <https://angular.dev/guide/http/http-resource>
- **Angular: Debouncing signals with `debounced`** — <https://angular.dev/guide/signals/debounced>
- **RxJS: operators** — <https://rxjs.dev/guide/operators>
- **RxJS: marble testing** — <https://rxjs.dev/guide/testing/marble-testing>

For the RxJS basics behind all of this, see [Class 19](Class19-Observables.md). To check
yourself, try the quiz **"Signal or observable?"** in [Quiz/index.html](Quiz/index.html).

---

*Internet Programming · UACS · Lecture 10*
