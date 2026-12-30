# Internet Programming — Exercises #10

Detailed tasks for the six exercises in `Exercises10.pptx`.

These exercises practise Classes 19 and 20. The first three are about **observables in general**: plain TypeScript in Node with RxJS, and no Angular at all. The last three bring them into **Angular**: HttpClient, `toSignal`, resources, and a search box. Keep the notes open: `Class19-Observables.md` and `Class20-AngularObservables.md` in `Lecture10/Materials`.

**Ground rules**

- **Exercises 1–3:** a folder with `npm init -y`, `npm install rxjs`, and `"type": "module"` in `package.json`. Node 24+ runs `.ts` files directly: `node exercise-01.ts`.
- **Exercises 4–6:** a fresh `ng new exercises10`. Add `provideHttpClient()` to `app.config.ts`.
- **A backend for exercises 4–5: json-server.** `npm install -D json-server`. Copy [`solution/server/db.seed.json`](solution/server/db.seed.json) to `server/db.json` (10 users, 30 posts; each post has `likes` and `publishedAt`, both stored as text). Run `npx json-server server/db.json` in a second terminal, and you have a REST API at `http://localhost:3000` that **really saves** what you send it. Use the current version (1.x), not tutorials for 0.17: see the hints.
- **Import everything from `'rxjs'`.** Operators live there too, so `'rxjs/operators'` is only needed in old code.
- **Check your output, don't just look at it.** Write down what you expect *before* you run, then compare. Timing is exactly where intuition fails.
- **AI is allowed**, together with the project's rules file. Check what it writes against the notes, especially:
  - `subscribe()` inside a component with no unsubscribe;
  - `toPromise()`;
  - nested `subscribe` calls instead of a mapping operator;
  - `catchError` in the wrong place.
- The solutions are in [`solution/`](solution/README.md). Try first.

---

## Exercise 1 — Observable Basics

**Practises:** `of`, `from`, `interval`, `new Observable`, `subscribe`, `unsubscribe`, teardown.

### 1.1 — Creating

Create three observables and subscribe to each with all three callbacks (`next`, `error`, `complete`):
- `of(1, 2, 3)`
- `from(['a', 'b'])`
- `interval(100)`

Which ones complete? Fix the one that doesn't with `take(3)`.

### 1.2 — By hand

Write `countdown(start, ms)`. It returns a `new Observable<number>` that emits `start`, `start - 1`, … `0` every `ms` milliseconds, then completes. Use `setInterval` inside, and return a **teardown** function that clears it.

Log something at the start of the function body. What is logged if you create the countdown but never subscribe? What if you subscribe twice?

### 1.3 — Unsubscribe early

Subscribe to `countdown(10, 50)` and call `unsubscribe()` after 175 ms. How many values arrive? Prove that the timer was really stopped. (The teardown is where to look.)

### 1.4 — Promise versus observable

Write a promise and an observable, each of which logs `"body"` and produces a value. Await the promise twice and subscribe to the observable twice. Explain the order of the logs: which one is **eager** and which is **lazy**, and which one runs **once per subscriber**?

### 1.5 — Back to a promise

Sometimes you need one value from a stream inside `async` code. Use `firstValueFrom` on `interval(5)`. What happens to the interval afterwards?

---

## Exercise 2 — Operators

**Practises:** `pipe`, `filter`, `map`, `toArray`, `scan`, `take`; pure functions as operators' arguments.

Rewrite the report from [Lecture 06's demo 3](../../Lecture06/Materials/Demos/03-loop-to-pipeline.ts) as an **observable pipeline**. The report lists living authors with at least two books, newest first, as `"Kazuo Ishiguro: 2 Novels, 1 Collection"`. Copy its data and its small helper functions (`isAlive`, `hasAtLeast`, `newestFirst`, …). They will not need to change.

1. **From an array:** start from `from(authors)`. Filtering works one item at a time, but **sorting needs all of them**. Which operator collects them?
2. **Over time:** let the authors arrive one by one, 30 ms apart:
   `from(authors).pipe(concatMap(a => of(a).pipe(delay(30))))`.
   Use the same pipeline. Does the result change? When does it appear?
3. **A live report:** with `scan`, emit an updated report every time a qualifying author arrives. `scan` is `reduce` over time.
4. **A stream that never ends:** make an observable that emits all the authors but never calls `complete()`. What does your pipeline from step 1 do now? Fix it with `take`.

---

## Exercise 3 — Four Kinds of Mapping

**Practises:** `switchMap`, `mergeMap`, `concatMap`, `exhaustMap`; timing; marble diagrams.

The input: three "clicks" at **0, 120 and 240 ms**. Each click starts a "request", made with `timer(ms)`:
- **a** takes 360 ms
- **b** takes 90 ms
- **c** takes 180 ms

The clicks stream completes at 300 ms.

1. Before running anything, **draw a timeline** and predict which results arrive, and in what order, for each of the four operators.
2. Run all four and compare with your prediction.
3. For each operator, name a real situation where it is the right choice. Think of a search box, a "Save" button, uploading several files, and a chat that must keep message order.
4. *(Optional)* Write the same four cases with `TestScheduler` from `rxjs/testing` and marble diagrams. They run in virtual time, so they are instant and exact.

---

## Exercise 4 — HttpClient

**Practises:** `provideHttpClient`, `HttpClient.get<T>`, a service, `toSignal`, error handling, an interceptor.

Use json-server (`/users`), or the public [JSONPlaceholder](https://jsonplaceholder.typicode.com/), which has the same routes.

1. A `UserApi` service (`ng g s users/user-api`) with `getUsers(): Observable<User[]>`. Sort the users by name inside the service.
2. A `UsersPage` that shows them in a table, using `toSignal`. Do not call `subscribe()` in the component.
3. **Loading and errors:** write your own operator, `toLoadState()`. It turns a request into a stream of `{ status: 'loading' }`, then `{ status: 'loaded', value }` or `{ status: 'error', message }`. In the template, use `@switch` on the status.

   Break the URL to check that the error state appears. Show the user a message, and put the details in the console.
4. **An interceptor:** a functional `HttpInterceptorFn` that counts running requests in a signal service. Show "2 request(s) running…" in the header.

   Make sure the count goes down when a request **fails** and when it is **cancelled**. Which operator runs in all three cases?
5. **A client model:** the server's user has `username`, `address.city` and `company.name`, and json-server's ids are strings while JSONPlaceholder's are numbers.
   - Write two types: `UserDto`, what the server sends, and `User`, what your components want: `{ id: string, name, handle: '@Bret', email, city, company }`.
   - Write a pure function `toUser(dto: UserDto): User`, and use it in the service: `map(dtos => dtos.map(toUser))`.
   - The components must never see a `UserDto`. Switch to JSONPlaceholder: what changes?
   - Ask for `get<unknown>` instead of `get<UserDto[]>`, and check the shape before mapping (a type guard, as in Lecture 05). Why is `get<UserDto[]>` only a promise to the compiler?

---

## Exercise 5 — httpResource

**Practises:** `httpResource`, reactive requests, `status()`, `isLoading()`, `error()`, `hasValue()`, `reload()`.

1. A `PostsPage` with a `<select>` of users 1–11 (user 11 does not exist).
2. **Two resources:**
   - the user, from `/users/{id}`;
   - their posts, from `/posts?userId={id}`. Use the request-object form (`{ url, params }`), not string gluing.
3. Show every state:
   - "Loading…";
   - an error for user 11 (with `statusCode()`: 404);
   - "No posts." when the list is empty;
   - the list.
4. Add a "(nobody)" option. If the request function returns `undefined`, what status does the resource have?
5. Add a **Reload** button. What status appears while it reloads, and what does `value()` return meanwhile?
6. Compare with exercise 4: what did you not have to write this time?
7. **Writing:** add a small form, "New post" with a title, that `POST`s to `/posts`, and a × button on each post that `DELETE`s it. Afterwards, `reload()` the posts.
   - Put the two writes in a `PostApi` service with `HttpClient`. A write is a one-off request, not a resource.
   - Disable the buttons while saving. What would a double click do otherwise?
   - Stop json-server and try to add a post: show a message, not a crash.
   - Look at `server/db.json` afterwards. Then try the same against JSONPlaceholder: does the new post survive a reload?
8. **Server shape, client shape, for posts:** in the database, `likes` is text (`"100"`) and `publishedAt` is an ISO date string.
   - The client `Post` has `likes: number` and `publishedAt: Date | null`; write `toPost`.
   - Use it through `httpResource`'s `parse` option, which receives the raw JSON as `unknown`.
   - Add an "Order" select: newest first, or most liked first. First sort the raw strings: what order do 12, 100 and 7 come in? Then sort the mapped numbers.
   - Show the date with the `date` pipe.
   - On the way out, map back: a new post is sent with `likes: "0"`, a numeric `userId`, and `publishedAt` as an ISO string, which is the database's convention, not yours.
   - Why should the client's ids stay strings? Hint: look at the id of a post you created.

---

## Exercise 6 — Search as You Type *(homework)*

Build a search box for the Chuck Norris API from [Lecture 05](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md): `https://api.chucknorris.io/jokes/search?query=…`.

**Requirements:**
- It waits until the user **stops typing** (300 ms) before searching.
- It does not search again for the same query, and `"abc "` counts the same as `"abc"`.
- It does not search for queries shorter than **3 characters** (the API answers `400`); it tells the user to keep typing instead.
- An **outdated request is cancelled** when a newer query starts. Check the Network tab: cancelled requests are marked.
- It hides explicit jokes and shows at most 20.
- It has **loading, error, empty and results** states. A failed search must not break the box: the next query has to work.

**Build it twice:**
1. **With RxJS:** `toObservable(query)` → `debounceTime` → `map(trim)` → `distinctUntilChanged` → `switchMap` → `toSignal`. Put the pipeline in a plain function that takes the query stream and a search function, so it can be tested.
2. **With signals:** `debounced(query, 300)` (experimental in Angular 22) and `httpResource`.

**Tests:**
- marble tests for the pipeline: debounce, the short query, cancellation, and an error followed by a working search;
- one component test with `HttpTestingController`, showing that fast typing sends **one** request.

---

## Hints

<details>
<summary><strong>Exercise 1</strong></summary>

- `subscribe` returns a `Subscription`; keep it in order to call `unsubscribe()` later.
- The function you pass to `new Observable(...)` runs **once per subscription**. The function it *returns* is the teardown: it runs on `complete`, on `error` **and** on `unsubscribe`.
- `toPromise()` is deprecated. Use `firstValueFrom` / `lastValueFrom`.

</details>

<details>
<summary><strong>Exercise 2</strong></summary>

- `toArray()` waits for `complete` and then emits one array. On a stream that never completes, it never emits.
- `scan((acc, x) => [...acc, x], [])` emits the growing list after every value. That is the difference from `reduce`, which emits only at the end.
- The helper functions are pure, so they work the same in `Array.filter` and in the `filter` operator.

</details>

<details>
<summary><strong>Exercise 3</strong></summary>

- **switchMap:** b, c. Click b cancels a, and b finishes at 210, before c arrives.
- **mergeMap:** b, a, c, in the order they **finish**.
- **concatMap:** a, b, c, one after another; the last arrives at 630 ms.
- **exhaustMap:** only a. b and c arrive while a is still running, so they are ignored.
- In marble strings each character is one frame (1 ms in `run` mode), `"119ms"` skips time, and `(AB)` means two values in the same frame.

</details>

<details>
<summary><strong>Exercise 4</strong></summary>

- `toSignal` must be called in an injection context, such as a field initializer. It unsubscribes when the component is destroyed.
- If the stream starts with `startWith(...)`, it has a value at once, so `toSignal(..., { requireSync: true })` gives a signal that is never `undefined`.
- `catchError` must **return** an observable, e.g. `of({ status: 'error', ... })`.
- Inside `@switch (state.status)`, each `@case` knows which kind of state it has, so `state.value` compiles only in the `'loaded'` case.
- New Angular 22 projects target ES2022, where `toSorted` does not exist; use `[...users].sort(...)`.
- An interceptor: `(request, next) => next(request).pipe(finalize(...))`. Register it with `provideHttpClient(withInterceptors([...]))`.

</details>

<details>
<summary><strong>Exercise 5</strong></summary>

- `httpResource<User>(() => id === undefined ? undefined : `${API}/users/${id}`)`: `undefined` means "no request", and the status is `idle`.
- Reading `value()` in the `error` state throws. Check `error()` or `hasValue()` first.
- `{ defaultValue: [] }` makes `value()` an empty array instead of `undefined` while loading.
- While reloading, `value()` keeps the previous data. While loading for a **new** user, it does not.
- **json-server 1.x:**
  - ids are always **strings**;
  - a query value that looks like a number is compared **as a number**, so `?userId=1` finds `"userId": 1` and not `"userId": "1"`. Keep foreign keys as numbers;
  - `?_limit=`, `?q=` and `--delay` are 0.17 syntax. In 1.x they return an **empty list**, without an error. Use `_page` / `_per_page`, `title:contains=…`, and DevTools' throttling.
- 4.5 and 5.8: keep the DTOs and the mapping functions in one file (`user-dto.ts`). They are pure functions, so test them without `TestBed`.
- `httpResource(() => url, { parse: parsePosts })`: the resource's type comes from `parse`, so no `<Post[]>` is needed. If `parse` throws, the resource goes to the `error` state.
- Text sorts character by character: `"7" > "12" > "100"`. Convert with `Number(...)` once, in the mapper, not in every sort.
- `new Date('2026-09-04T02:30:00.000Z')` parses ISO text, and `date.toISOString()` writes it back.
- json-server 1.x ignores an `id` in a `POST` body and invents a random one (`"9KyEDuprbJw"`), so `Number(id)` would be `NaN`. Ids are labels, not numbers.
- 5.7: `await firstValueFrom(this.api.create(post))`, then `this.posts.reload()`. Wrap it in `try` / `catch` / `finally` for the error message and the `saving` flag.

</details>

<details>
<summary><strong>Exercise 6</strong></summary>

- Put `catchError` **inside** the `switchMap`, on the request. If you put it on the outer stream, the first error ends the search box for good.
- Use `new HttpParams().set('query', q)` or `{ params: { query } }`; it encodes `&` and spaces for you.
- `debounced(...)` returns a resource. Its `value()` keeps the last settled query while the user types, so the `httpResource` that reads it only fires after the pause.
- In a component test, `fixture.whenStable()` waits for open HTTP requests. Before flushing a request, use `TestBed.tick()`.

</details>
