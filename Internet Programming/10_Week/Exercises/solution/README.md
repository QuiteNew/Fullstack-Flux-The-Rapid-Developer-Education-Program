# Lecture 10 — Solutions

Exercises 1–3 are Node scripts with RxJS, in [`node/`](node). Exercises 4–6 are an Angular 22 app, in [`src/app`](src/app). The app was created with `ng new solution --prefix uacs --ai-config claude-code` (CLI 22.2.7), and its lockfile installs Angular 22.3.0 and RxJS 7.8.2.

```bash
npm install

node node/exercise-01.ts      # each script checks itself: PASS / FAIL
node node/exercise-02.ts
node node/exercise-03.ts

npm run all                   # both at once: json-server (:3000) and the app (:4200)
# …or separately, in two terminals:
npm run api                   # json-server at http://localhost:3000
npm start                     # http://localhost:4200 (the search pages need the internet)
npm test                      # 25 tests
npm run api:reset             # throw away the changes made through the app
```

## Exercises 1–3 (`node/`)

| File | What it shows |
|---|---|
| `exercise-01.ts` | `of` / `from` / `interval`; a hand-written `countdown` with a teardown; unsubscribing early stops the timer; a promise is eager and runs once, an observable is lazy and runs once per subscriber; `firstValueFrom` |
| `exercise-02.ts` | Lecture 06's author report as a pipeline: `filter` and then `toArray` before sorting; the same pipeline over time; `scan` for a live report; a stream that never completes, fixed with `take` |
| `exercise-03.ts` | `switchMap` (b, c), `mergeMap` (b, a, c), `concatMap` (a, b, c) and `exhaustMap` (a) on the same timed clicks, first in real time and then as marble tests with `TestScheduler` |
| `check.ts` | the small `check` / `record` helpers |

## Exercises 4–6 (`src/app`)

| Page | Files | What it shows |
|---|---|---|
| `/users` (4) | `users/user-api.ts`, `users/users-page.ts`, `shared/load-state.ts`, `users/user-dto.ts` | HttpClient in a service; a custom operator `toLoadState()` (loading → loaded / error); `toSignal(..., { requireSync: true })`; `@switch` narrowing the union in the template; the server's shape mapped to a client model (`UserDto` → `User`) |
| (all pages) | `shared/busy.ts` | a functional interceptor that counts running requests; `finalize` lowers the count on success, failure **and** cancel |
| `/posts` (5) | `posts/posts-page.ts`, `posts/post-api.ts` | two `httpResource`s that react to a signal; idle when the request is `undefined`; 404 with `statusCode()`; empty state; `reload()`; adding and deleting posts (`POST`, `DELETE`, then `reload()`); `parse` maps text `likes` to a number and `publishedAt` to a `Date`, then "newest" / "most liked" sorting |
| `/search` (6) | `jokes/search-pipeline.ts`, `jokes/search-rx.ts`, `jokes/joke-api.ts` | the search box with RxJS: `debounceTime` → `trim` → `distinctUntilChanged` → `switchMap`, and `catchError` on the inner request |
| `/search-signals` (6) | `jokes/search-signals.ts` | the same box with `debounced()` (experimental in Angular 22) and `httpResource` |

## The backend: json-server

`/users` and `/posts` read from **json-server 1.0.0-beta.15**, a REST API over a JSON file.
- `npm run api` copies `server/db.seed.json` to `server/db.json` (only if it does not exist yet) and serves it at port 3000.
- Every `POST`, `PATCH`, `PUT` and `DELETE` is written into `server/db.json`. That file is ignored by git; the seed is not.
- `npm run api:reset` restores the seed.

To use the public JSONPlaceholder instead, change `API` in `src/app/shared/api.ts`. The mappers in `users/user-dto.ts` turn both servers' shapes into the same client model. Reading works the same; writing only pretends, and its posts have no likes or dates (they map to 0 and none).

## Server shape, client shape

`users/user-dto.ts` holds the server's types (`UserDto`, `PostDto`, `NewPostDto`) and pure functions between them and the client model in `users/user.ts`:
- `toUser`, `toPost` and `toNewPostDto` reshape the data;
- `parseUser`, `parseUsers` and `parsePosts` check the shape first and then map.

They are used everywhere data crosses the border:
- `UserApi` and `PostApi`, via `map(...)`;
- both `httpResource`s, via `parse`.

Components only ever see `User` and `Post`. Client ids are strings, because json-server invents random ids like `"9KyEDuprbJw"` for new posts.

Three things that surprised us in json-server 1.x:
- **Ids are always strings.**
- **Query values that look like numbers are compared as numbers.** `?userId=1` does not match `"userId": "1"`, so `userId` is a number in the data.
- **0.17-style `?_limit=` and `?q=` return an empty list** instead of an error.

## Tests

- `users/users.spec.ts`:
  - HttpClient observables are cold;
  - the page's loading and error states;
  - the interceptor's count drops for a cancelled request.
- `posts/posts-page.spec.ts`:
  - loading → resolved;
  - adding (the `POST` body, in the server's shape, then a reload) and deleting; a failed save shows a message;
  - likes, dates, and sorting by likes as numbers;
  - 404 and empty;
  - changing the user cancels the running request;
  - idle;
  - `reloading`.
- `users/user-dto.spec.ts`: the mappers on their own: flattening, numeric vs string ids, `"100"` → `100`, ISO text → `Date`, defaults, mapping back, rejecting bad data.
- `jokes/search.spec.ts`:
  - marble tests for the pipeline (debounce, too short, repeated query, cancellation, an error followed by a working search);
  - both search pages send **one** request for fast typing and hide explicit jokes.

**Two things worth knowing:**
- New Angular 22 projects target ES2022, so `toSorted` does not compile; `user-api.ts` uses `[...users].sort(...)`.
- In component tests, `fixture.whenStable()` waits for open HTTP requests, so the specs use `TestBed.tick()` before flushing a request.
