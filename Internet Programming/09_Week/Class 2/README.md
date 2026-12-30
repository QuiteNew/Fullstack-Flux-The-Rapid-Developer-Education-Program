# Class 18 — Routing

Companion notes for `Class18-Routing.pptx`. The slides are the outline; this is the content.
Section numbers map to slide numbers.

So far every Angular app in this course has been a single screen: a counter, a todo list, an
authors table. Real applications have many screens — a list, a detail page, an edit form, a
login page — and each of them should have its own **address**. This class is about the
**router**: the part of Angular that maps the URL in the address bar to the component on the
screen, and keeps the two in step when the user clicks a link, presses Back, or pastes a link
somebody sent them.

Every example comes from the Lecture 09 solution project (`Lecture09/Exercises/solution`),
built with **Angular 22.2.6** and **Angular CLI 22.2.7**. It builds without warnings and its 17
tests pass, including a file of routing tests (`app.routes.spec.ts`) that checks the claims made
here with Angular's own `RouterTestingHarness`. The app has a todo list with detail and edit
pages, a pretend login that protects a statistics page, and — the homework — a lazily loaded
conference schedule with its own child routes.

The todo list's state lives in a service, `TodoStore`, injected wherever it is needed. Services
and `inject()` are the subject of [Class 17](Class17-ServicesDI.md); here we only use them.

**Contents**

1. [Single-page applications](#1-single-page-applications-slide-3)
2. [Routes](#2-routes-slide-4)
3. [Navigating](#3-navigating-slide-5)
4. [Route parameters](#4-route-parameters-slide-6)
5. [Nested routes](#5-nested-routes-slide-7)
6. [Lazy loading](#6-lazy-loading-slide-8)
7. [Guards](#7-guards-slide-9)
8. [Common mistakes](#8-common-mistakes)
9. [Vocabulary](#9-vocabulary)

---

## 1. Single-page applications (slide 3)

### One page, many views

A traditional website is a set of separate HTML documents. Clicking a link asks the server for
a new page; the browser throws away the old one — its DOM, its JavaScript variables, its scroll
position — and draws the new one from scratch.

A **single-page application** (SPA) loads one HTML document, once. After that, JavaScript
replaces *parts* of the page. An Angular app is exactly this: `index.html` contains little more
than `<uacs-root></uacs-root>`, and everything you see is drawn by components. Moving from the
todo list to a todo's detail page does not load a new document; Angular removes one component
and puts another in its place.

That is faster (no full reload, the app's state survives) — but it creates a problem.

### The URL still matters

If the app never leaves `index.html`, then without a router the address bar would always say
`http://localhost:4200/`. Users would lose three things they take for granted:

- **Bookmarks.** A bookmark saves an address. If every screen has the same address, a bookmark
  can only ever bring you back to the start.
- **The Back button.** Back walks through the browser's history of addresses. With one address,
  Back leaves the app entirely.
- **Sharing a link.** "Look at this talk" only works if the talk has its own URL.

The router fixes this. It gives every view its own address, changes the address bar when the
user navigates inside the app (without reloading — it uses the browser's History API), and does
the reverse when the user arrives *from* an address: reads the URL and shows the matching
component. Typing `http://localhost:4200/todos/2` into a new tab opens the detail page of todo
#2 directly, as if the app had been a set of separate pages all along.

### You have done this before

In [Lecture 05](../../Lecture05/Materials/Class10-WebapiFetch.md#6-sending-data-and-building-urls-slide-6)
you built search URLs with `URL` and `URLSearchParams` instead of gluing strings — and in the
Chuck Norris exercise
([4.3 — Search](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#43--search)) a query like
`fish & chips` had to become `?query=fish+%26+chips`. A URL like that is *shareable*: everything
needed to repeat the search is in the address. The same idea applies to your own app's
addresses. If the conference schedule is filtered to the Angular track, the address should say
so — `/conference/talks?track=Angular` — so that the filtered list can be bookmarked and sent
to someone. Section 4 shows how.

> **Rule of thumb:** if a user might want to come back to it, or send it to someone, it belongs
> in the URL.

---

## 2. Routes (slide 4)

### `app.routes.ts` — path → component

A **route** is an object that says "for this path, show this component". The list of routes
lives in `app.routes.ts`, which `ng new` creates (empty) for you. Here is the solution's file,
in full:

```ts
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'todos' },

  // Exercise 1
  { path: 'todos', component: TodoPage, title: 'Todos' },
  { path: 'scoped', component: ScopedPage, title: 'Two stores' },

  // Exercises 3–5: lazy routes. The component's code is downloaded the first time the route
  // is visited — look for the separate chunk files in the Network tab, or in `ng build`'s output.
  {
    path: 'todos/:id',
    loadComponent: () => import('./todos/todo-detail').then((m) => m.TodoDetail),
    title: 'Todo',
  },
  {
    path: 'todos/:id/edit',
    loadComponent: () => import('./todos/todo-edit').then((m) => m.TodoEdit),
    canDeactivate: [unsavedChangesGuard],
    title: 'Edit todo',
  },

  // Exercise 5: a guarded page
  { path: 'login', component: Login, title: 'Log in' },
  { path: 'stats', component: Stats, canActivate: [authGuard], title: 'Statistics' },

  // Exercise 6: a whole lazy section with its own child routes
  {
    path: 'conference',
    loadChildren: () => import('./conference/conference.routes').then((m) => m.CONFERENCE_ROUTES),
  },

  // Exercise 3: last, because routes are matched in order and ** matches everything.
  { path: '**', component: NotFound, title: 'Not found' },
];
```

Read it as a table. The simplest entries are `{ path, component }`: when the URL is `/todos`,
show `TodoPage`. Paths are written **without a leading slash** — `'todos'`, not `'/todos'`.
Everything else in the file — `:id`, `loadComponent`, `canDeactivate`, `loadChildren` — is a
later section of these notes.

### `provideRouter(routes)` in `app.config.ts`

The routes do nothing until the router is given them. That happens once, in `app.config.ts`:

```ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: route parameters, query parameters and route data
    // arrive as component inputs with the same name (:id → input `id`).
    provideRouter(routes, withComponentInputBinding()),
  ],
};
```

`provideRouter(routes)` is what a new project already contains. The extra
`withComponentInputBinding()` is optional but worth turning on in every project — section 4
explains what it does.

### Matching in order

When the URL changes, the router walks the list **from the top** and uses the **first** route
that matches. Two consequences:

- More specific routes should come before more general ones.
- The **wildcard** route, `path: '**'`, matches *any* URL — so it must be **last**. It is the
  "page not found" route: `/no/such/page`, or the deliberately broken `/nowhere` link in the
  solution's navigation bar, ends up on `NotFound`.

What if you get the order wrong? Move `{ path: '**', … }` to the top of the list and *every*
address shows the not-found page: the router asks `**` first, `**` says yes, and the search
stops. Navigating to `/todos` still leaves `/todos` in the address bar, but the screen says
"Page not found". (Checked with the test harness on a copy of the solution.) The comment on the
solution's last route is there so nobody "tidies" it into a different position.

### Redirects

`{ path: '', pathMatch: 'full', redirectTo: 'todos' }` means: when the path is empty — the user
opened `http://localhost:4200/` — go to `/todos` instead. The address bar changes too, so the
user sees `/todos`. (The routing tests check exactly this: navigating to `/` ends with the
router's URL equal to `/todos`.)

`pathMatch` says how much of the URL must match:

- `'prefix'` (the default) — the route's path must match the *start* of the URL;
- `'full'` — the route's path must match the *whole* remaining URL.

Every URL starts with the empty string, so an empty path with prefix matching would match
everything. For an empty-path redirect you always want `'full'`.

Angular knows this is a common slip and refuses the configuration outright. Leave out
`pathMatch` on the empty-path redirect and the first navigation fails with:

```
NG04014: Invalid configuration of route '{path: "", redirectTo: "todos"}': please provide
'pathMatch'. The default value of 'pathMatch' is 'prefix', but often the intent is to use 'full'.
```

### Route titles

`title: 'Edit todo'` sets the browser tab's title when that route is active. Open
`/conference/talks` and the tab says **Talks**; open a broken link and it says **Not found**;
open `/todos/2/edit` and it says **Edit todo**. It costs one property per route and makes the
browser history (and the list of open tabs) readable. Without it, every page of the app would
have the same title, the one from `index.html`.

---

## 3. Navigating (slide 5)

### `<router-outlet>` — where the view goes

The routes say *which* component to show; `<router-outlet>` says *where*. This is the root
component's template, `app.html`:

```html
<header>
  <h1>Lecture 09</h1>
  <nav>
    <a routerLink="/todos" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Todos</a>
    <a routerLink="/scoped" routerLinkActive="active">Two stores</a>
    <a routerLink="/stats" routerLinkActive="active">Statistics</a>
    <a routerLink="/conference" routerLinkActive="active">Conference</a>
    <a routerLink="/nowhere">A broken link</a>
    <span class="user">{{ session.user() ?? 'not logged in' }}</span>
  </nav>
</header>
<main>
  <router-outlet />
</main>
```

The header is always there. The `<main>` element holds whichever component matches the current
URL: `TodoPage` on `/todos`, `Stats` on `/stats`, `NotFound` on `/nowhere`. When the URL
changes, the router removes the old component (its `ngOnDestroy` runs, if it has one —
[Class 13](../../Lecture07/Materials/Class13-ModernAngular.md#8-component-lifecycle-slide-10))
and creates the new one right after the outlet in the DOM.

`RouterOutlet`, `RouterLink` and `RouterLinkActive` are ordinary standalone directives, so the
component that uses them must list them in `imports` — `App` imports all three.

### `routerLink` instead of `href`

```html
<a routerLink="/todos">Todos</a>
```

A `routerLink` is still a real `<a>` element with a real `href` — right-click → *Open in new
tab* works, and so does copying the link. The difference is what happens on a normal click:
the router intercepts it, updates the address bar and swaps the component, **without**
reloading the page. A plain `<a href="/todos">` would work too, but it reloads the whole app:
everything is downloaded and started again, and all in-memory state — the todos you added, the
logged-in user — is gone.

`routerLink` takes either a string or an array of **segments**. The array form is the one to
use when part of the address is data:

```html
<a [routerLink]="['/todos', todo.id]">details</a>
<a [routerLink]="['/todos', todo.id, 'edit']">Edit</a>
```

The router joins the segments with `/`: `['/todos', 2]` becomes `/todos/2`. Note the square
brackets: `routerLink="/todos"` passes a fixed string, `[routerLink]="[...]"` passes an expression ([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#1-template-syntax-and-data-binding-slide-3)).

### `routerLinkActive` — "you are here"

`routerLinkActive="active"` adds the CSS class `active` to the link while its route is the
current one, and removes it otherwise — the navigation bar can highlight the current page with
one CSS rule and no code.

By default a link counts as active when the current URL *starts with* the link's path.
On `/todos/2`, a link to
`/todos` would therefore also be "active" — which is why the solution's **Todos** link adds
`[routerLinkActiveOptions]="{ exact: true }"`: with it, the link is active on `/todos` only.
(Checked on a copy of the solution: on `/todos/2`, a plain `routerLinkActive` link to `/todos`
gets the class, the one with `exact: true` does not.) The other links leave the default on
purpose — **Conference** should stay highlighted on every `/conference/...` page.

### `Router.navigate()` — from code

Sometimes navigation is the *result* of something rather than a click on a link: after a form
is saved, after logging in. Inject the `Router` and call it:

```ts
export class TodoEdit implements HasUnsavedChanges {
  private readonly router = inject(Router);
  // ...
  protected save(): void {
    this.store.rename(this.id(), this.draft());
    // After saving, draft and todo agree again, so dirty() is false and the guard lets us go.
    void this.router.navigate(['/todos', this.id()]);
  }
}
```

- `router.navigate([...segments])` takes the same array as `[routerLink]`.
- `router.navigateByUrl('/stats')` takes a whole URL as a string — useful when the URL came
  from somewhere else, such as the `returnUrl` in section 7.

Both return a `Promise<boolean>` that settles when the navigation is finished (it can be
refused by a guard). The solution does not need the result, so it writes `void` in front — that
tells the reader, and the linter, that ignoring the promise is deliberate.

> **Links for links, code for consequences.** If the user clicks something that *is* a
> link — it goes somewhere — use `routerLink`: it gets an `href`, middle-click, "copy link" and
> correct accessibility for free. Use `router.navigate()` only when navigation follows an
> action, like saving.

---

## 4. Route parameters (slide 6)

### `/movies/:id` — one route, many addresses

The detail page of todo #1 is `/todos/1`, of todo #2 is `/todos/2`. You do not write a route
for every todo; you write one route with a **parameter**:

```ts
{ path: 'todos/:id', loadComponent: () => import('./todos/todo-detail').then((m) => m.TodoDetail) }
```

The colon makes `:id` a placeholder: it matches any single segment, and the router remembers
what it matched under the name `id`. The slide's example, `/movies/:id`, is the same pattern.
A route can have several parameters (`/courses/:courseId/students/:studentId`) and a parameter
can be followed by fixed segments, as in `todos/:id/edit`.

### `withComponentInputBinding()` — parameters as component inputs

How does `TodoDetail` find out which todo to show? With `withComponentInputBinding()` turned on
in `app.config.ts`, the answer is: the same way any component receives data — through an
**input** ([Class 15, section 4](../../Lecture08/Materials/Class15-ComponentsTemplates.md#4-child-components-inputs-and-outputs-slide-6)).
A route parameter called `id` is bound to an input called `id`:

```ts
export class TodoDetail {
  // Route parameters are always strings; numberAttribute converts "2" to 2.
  readonly id = input.required({ transform: numberAttribute });
  protected readonly store = inject(TodoStore);
  // When the URL changes from /todos/1 to /todos/2, Angular may reuse this component —
  // the input changes, and so does this computed. No ngOnInit, no subscribing to the route.
  protected readonly todo = computed(() => this.store.byId(this.id()));
}
```

Three things to notice:

1. **Parameters are strings.** The URL is text, so `:id` is `"2"`, not `2`. The todos have
   numeric ids, and `"2" === 2` is `false` — `byId` would find nothing. The input's
   `transform: numberAttribute` converts the string to a number on the way in. (The routing
   tests check this: `/todos/2` shows "Todo #2" and the text of the second todo.)
   What about `/todos/abc`? `numberAttribute` turns `"abc"` into `NaN`, no todo has that id,
   and the page says "No todo #NaN". Not pretty, but not a crash either.
2. **The rest is signals.** `id` is a signal like any other input, so `todo` is a `computed`
   that follows it ([Class 16](../../Lecture08/Materials/Class16-Signals.md#3-computed-slide-5)).
   If the user goes from `/todos/1` to `/todos/2` and the router decides to keep the same
   component, the input changes, the computed recalculates, and the template updates. Nothing
   has to be "reloaded".
3. **The template handles "not found".** `/todos/99` is a valid address for this route — the
   route only says "one segment", not "an id that exists". The template's `@if (todo(); as todo)
   … @else` shows "No todo #99" instead of crashing.

The name must match exactly: `:id` in the route, `id` in the component. If you rename one and
not the other, the input simply never receives a value.

### The older way: `ActivatedRoute`

Tutorials, older projects and AI assistants will often show this instead:

```ts
// Older style — still works, but not needed in a new project
export class TodoDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      // ...load the todo
    });
  }
}
```

`ActivatedRoute` is the service that describes the current route; `paramMap` is an
**observable** of its parameters (RxJS — you will meet observables properly later). It still
works and you will read code like it, but with `withComponentInputBinding()` you need neither
`ngOnInit` nor a subscription, and the component does not even know it is used by a route — it
just has an input. That also makes it easy to test, and to reuse inside another template.

### Query parameters: `?sort=year&page=2`

A path parameter **identifies** something: *which* todo, *which* talk. A **query parameter**
**describes how to show** it: sorted by year, page 2, only the Angular track. Query parameters
are optional, can come in any order, and do not need a route of their own — `/conference/talks`
and `/conference/talks?track=Angular` are the same route.

`withComponentInputBinding()` binds query parameters to inputs too. The conference talk list:

```ts
// /conference/talks?track=Angular — the query parameter arrives as the `track` input.
// Putting the filter in the URL makes it bookmarkable and shareable — a query string, as in Lecture 05.
export class TalkList {
  readonly track = input<string>();
  protected readonly store = inject(ConferenceStore);
  protected readonly talks = computed(() => this.store.schedule(this.track()));
}
```

`track` is an optional input: on `/conference/talks` it is `undefined` and `schedule` returns
every talk; on `/conference/talks?track=Angular` it is `'Angular'` and the list shows only the
Angular talks (the routing tests check that only the three Angular talks appear).

To *create* such a link, `routerLink` has a companion input, `queryParams`:

```html
<a routerLink="talks" [queryParams]="{}" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">All talks</a>
@for (track of store.tracks(); track track) {
  <a routerLink="talks" [queryParams]="{ track }" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ track }}</a>
}
```

Clicking **Angular** changes the address to `/conference/talks?track=Angular`; the `track`
input changes; the computed list follows. There is no filter state in the component at all —
**the URL is the state**. Reload the page, bookmark it, paste it into a chat: the filter
survives, because it is in the address. `{ track }` is JavaScript shorthand for
`{ track: track }`, and `[queryParams]="{}"` on "All talks" makes a link with no query string.

From code, query parameters go in the second argument:

```ts
this.router.navigate(['/conference/talks'], { queryParams: { track: 'Angular' } });
```

The same thing happens with the login page in section 7: `/login?returnUrl=%2Fstats` gives the
`Login` component a `returnUrl` input with the value `'/stats'`.

### Loading the data for the id

In this app the data is already in memory, in a service, so `store.byId(id)` is instant. In a
real app the detail page has to **fetch** the item from a server — and fetch it again whenever
the `id` changes, and show "loading" in between, and cope with errors, and ignore an old answer
that arrives after a newer one (the race you met in Lecture 05's weather exercise). Angular's
tool for "load something that depends on a signal" is a **resource**, and it is the subject of
Lecture 10. The shape stays the same as here: the `id` input in, a signal of the loaded data
out.

---

## 5. Nested routes (slide 7)

### `children`

Some pages share a frame. Every conference page has the same heading and the same row of track
links; only the part below changes. Instead of repeating the frame in each component, routes
can be **nested**: a parent route shows a **layout component**, and its `children` routes are
shown *inside* it.

This is `conference.routes.ts`:

```ts
export const CONFERENCE_ROUTES: Routes = [
  {
    path: '',
    component: ConferenceLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'talks' },
      { path: 'talks', component: TalkList, title: 'Talks' },
      { path: 'talks/:id', component: TalkDetail, title: 'Talk' },
      { path: 'talks/:id/edit', component: TalkEdit, canDeactivate: [unsavedChangesGuard], title: 'Edit talk' },
      { path: 'speakers/:id', component: SpeakerDetail, title: 'Speaker' },
    ],
  },
];
```

These routes are mounted under `conference` in `app.routes.ts` (with `loadChildren`, section 6),
so the paths add up: `conference` + `''` + `talks/:id` = `/conference/talks/3`. Each level
contributes its part of the URL. The empty-path child redirect works exactly like the one at the
top level: `/conference` becomes `/conference/talks` (tested).

### Layout components with their own `<router-outlet>`

The layout is a normal component whose template has its own `<router-outlet>`:

```ts
@Component({
  selector: 'uacs-conference-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <h2>UACS Dev Days 2026</h2>
    <nav class="tracks" aria-label="Tracks">
      <a routerLink="talks" [queryParams]="{}" ...>All talks</a>
      @for (track of store.tracks(); track track) { ... }
    </nav>
    <router-outlet />
  `,
})
export class ConferenceLayout { ... }
```

On `/conference/talks/3` there are now **two** outlets in play:

```
App                      app.html: header, nav, <router-outlet>
└── ConferenceLayout     the 'conference' route:  heading, track links, <router-outlet>
    └── TalkDetail       the 'talks/:id' child route
```

The top-level outlet shows the component of the top-level route; the layout's outlet shows the
component of the child route. Moving from `/conference/talks/3` to `/conference/speakers/2`
changes only the inner outlet — the layout stays on screen, it is not destroyed and recreated.

### Relative links

Inside the conference section the links do not start with `/`. A `routerLink` without a leading
slash is **relative to the current route**, just as a relative path in a file system or an
`href="../style.css"` in HTML:

| In component (route) | Link | Goes to |
|---|---|---|
| `ConferenceLayout` (`/conference`) | `routerLink="talks"` | `/conference/talks` |
| `TalkList` (`talks`) | `[routerLink]="[talk.id]"` | `/conference/talks/3` |
| `TalkList` (`talks`) | `[routerLink]="['../speakers', talk.speakerId]"` | `/conference/speakers/2` |
| `TalkDetail` (`talks/:id`) | `routerLink="edit"` | `/conference/talks/3/edit` |
| `TalkDetail` (`talks/:id`) | `routerLink=".."` | `/conference/talks` |
| `TalkDetail` (`talks/:id`) | `[routerLink]="['../../speakers', speaker.id]"` | `/conference/speakers/2` |

Those are the `href` values Angular actually renders, read from the page on
`/conference/talks` and `/conference/talks/3` (with talk and speaker numbers from the sample data).
Notice that `..` goes up **one URL segment**: from `/conference/talks/3` it gives
`/conference/talks`, and two of them give `/conference`.

The benefit: the whole section knows nothing about where it is mounted. If the app later moves
it from `/conference` to `/events/2026`, only one line in `app.routes.ts` changes. The one
absolute path in the section is in `TalkEdit.save()` — `['/conference/talks', this.id()]` — and
it is the one line that would have to change too.

---

## 6. Lazy loading (slide 8)

### `loadComponent` and `loadChildren`

Normally every component the app uses is compiled into the JavaScript bundle that the browser
downloads before it can show anything. A component listed with `component: TodoPage` is
imported at the top of `app.routes.ts`, so it is part of that first download.

**Lazy loading** moves a route's code into a separate file that is downloaded only when it is
needed:

```ts
{
  path: 'todos/:id',
  loadComponent: () => import('./todos/todo-detail').then((m) => m.TodoDetail),
},
{
  path: 'conference',
  loadChildren: () => import('./conference/conference.routes').then((m) => m.CONFERENCE_ROUTES),
},
```

- `loadComponent` is for one component. The function returns a promise of the component class.
- `loadChildren` is for a whole section: it returns a promise of a `Routes` array, and
  everything those routes use — here, all five conference components and the conference
  store — goes into the separate file.

The key is the `import(...)` **function**, a *dynamic import*: unlike the `import ... from`
statement at the top of a file, it runs when it is called and returns a promise
([Lecture 05](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md) — it is just another
async operation). The build tool sees it and splits that module into its own **chunk**.

One rule makes this work: a lazy component must **not** also be imported normally anywhere in
the eager part of the app. `app.routes.ts` never writes `import { TodoDetail } from ...` at the
top; if it did, the component would be in the main bundle anyway and the lazy route would save
nothing.

### A smaller first download

`ng build` lists the chunks it produced. For the solution:

```
Initial chunk files | Names             |  Raw size | Estimated transfer size
main-LD6IDUYO.js    | main              | 243.51 kB |                66.47 kB
styles-5INURTSO.css | styles            |   0 bytes |                 0 bytes

                    | Initial total     | 243.51 kB |                66.47 kB

Lazy chunk files    | Names             |  Raw size | Estimated transfer size
chunk-DSg1pvKL.js   | conference-routes |   9.41 kB |                 2.93 kB
chunk-DA4-sWGJ.js   | todo-edit         |   1.76 kB |               885 bytes
chunk-CHaJPbVl.js   | todo-detail       |   1.30 kB |               712 bytes
```

(Your numbers and file names will differ slightly — the names contain a hash of the contents,
and the sizes change with the Angular version.) The *initial* files
are what every visitor downloads before the first screen appears. The *lazy* chunks are
downloaded only by visitors who go there. In this small app the saving is tiny, but in a real
one — an admin section, a reporting module with a charting library, a rarely used settings
page — lazy loading is the difference between a first page that appears in one second and one
that appears in five.

### Loaded the first time the route is visited

Open the browser's DevTools, **Network** tab, and start on `/todos`. Nothing about the
conference has been downloaded. Click **Conference**: a request for a `chunk-….js` file appears
(the one `ng build` listed as `conference-routes`), and then the page shows. Go back to the
todos and to the conference again: no new request — a chunk is downloaded once and then kept,
like any other script.

The cost is a small delay on that first visit. For the main screens of an app, eager loading is
fine; lazy-load what is big, or what most users never open.

---

## 7. Guards (slide 9)

A **guard** is a function the router calls *during* navigation, before the change happens, to
ask "may this navigation go ahead?". It answers `true` (go ahead), `false` (stay where you are),
or a `UrlTree` (go somewhere else instead). Guards are attached to routes:

```ts
{ path: 'stats', component: Stats, canActivate: [authGuard] },
{ path: 'todos/:id/edit', loadComponent: ..., canDeactivate: [unsavedChangesGuard] },
```

### `canActivate` — may the user enter?

The statistics page is only for logged-in users. The guard:

```ts
// A guard is just a function. inject() works inside it, because the router calls it
// in an injection context. Returning a UrlTree means "go there instead".
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(Session).loggedIn()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
```

`Session` is a service ([Class 17](Class17-ServicesDI.md)) holding the current user in a signal.
The guard receives the route being entered and the router `state`; `state.url` is the URL the
user was trying to reach. If the user is logged in, the guard returns `true`. If not, it does
not just say no — it sends the user to the login page, and remembers where they wanted to go.

The round trip, as you can try it in the solution:

1. Logged out, click **Statistics**. The guard runs, returns a `UrlTree`, and the address bar
   shows `/login?returnUrl=%2Fstats` (the `/` is encoded as `%2F` — it is a query value, just
   like Lecture 05's search terms). The `Stats` component is never created.
2. `Login` reads `returnUrl` as an input — query parameters are bound too — and shows "You need
   to log in to see `/stats`".
3. Log in. `Login` calls `this.router.navigateByUrl(this.returnUrl() ?? '/todos')`.
4. Now the guard returns `true`, and the user is on `/stats`.

Both outcomes are in the routing tests: logged out, `/stats` ends at exactly
`/login?returnUrl=%2Fstats`; logged in, it stays at `/stats`.

### Redirect by returning a `UrlTree`

Why `createUrlTree` instead of calling `router.navigate('/login')` inside the guard and
returning `false`? Returning a `UrlTree` tells the router "cancel this navigation and do that
one instead" as **one** decision, which the router can handle cleanly — the redirect replaces the
refused navigation rather than racing with it. A `UrlTree` is the router's own representation of
an address; `createUrlTree` builds one from the same segments and options as `navigate`.

> **A guard is not security.** The guard runs in the user's browser, and anything in the browser
> can be changed by the user. It keeps honest users out of pages they cannot use; the *data* on
> those pages must still be protected by the server, which checks every request. This app's
> "login" does not even have a password — it only shows how the guard decides and redirects.

### `canDeactivate` — unsaved changes?

`canDeactivate` runs in the other direction: when the user tries to **leave** a route. The
classic use is a form with unsaved changes. The guard:

```ts
export interface HasUnsavedChanges {
  readonly dirty: Signal<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component.dirty() || confirm('You have unsaved changes. Leave this page anyway?');
```

A `canDeactivate` guard receives the **component** being left. This one does not care which
component it is, only that it has a `dirty` signal — that is what the `HasUnsavedChanges`
interface says, and both `TodoEdit` and the conference `TalkEdit` implement it. One guard, any
number of forms.

In `TodoEdit`, `dirty` compares the draft with the stored text:

```ts
protected readonly todo = computed(() => this.store.byId(this.id()));
// linkedSignal (Lecture 08): an editable copy that starts from the stored text,
// and starts again if the todo itself changes.
protected readonly draft = linkedSignal(() => this.todo()?.text ?? '');
readonly dirty = computed(() => this.draft() !== (this.todo()?.text ?? ''));
```

(`linkedSignal` is from [Class 16](../../Lecture08/Materials/Class16-Signals.md#4-linkedsignal-slide-6).)
What happens in the browser:

- Change the text on `/todos/2/edit` and click **Cancel**, or a link in the header:
  the browser's `confirm()` dialog asks. Answer *Cancel* (no) and you stay on the edit page with
  your text; answer *OK* (yes) and you leave, losing the edit.
- Click **Save** instead: `save()` stores the text, so draft and stored text are equal again,
  `dirty()` is `false`, and the `router.navigate` in `save()` goes through without asking.
- Make no change at all: `dirty()` is `false`, and leaving never asks.

Note what the guard does **not** cover: closing the tab, or typing a new address into the
address bar. Those leave the app entirely — the router is never asked. (The browser's
`beforeunload` event is the tool for that case.)

### Functional guards with `inject()`

Both guards above are plain **functions** with a type: `CanActivateFn`, `CanDeactivateFn<T>`.
They get services with `inject()`, which works there because the router calls guards in an
injection context ([Class 17](Class17-ServicesDI.md)). The CLI generates exactly this shape —
`ng generate guard auth/auth` (CLI 22.2.7) asks which kind of guard you want (`CanActivate`,
`CanActivateChild`, `CanDeactivate`, `CanMatch`) and produces:

```ts
export const authGuard: CanActivateFn = (route, state) => {
  return true;
};
```

— a starting point that lets everyone in, waiting for your logic. Functional guards are the
default (`--functional` is `true`).

In older projects and tutorials you will find guards as **classes** —
`@Injectable() class AuthGuard implements CanActivate { canActivate(...) {...} }` — with the
services in the constructor. They do the same job. In a new project, write functions.

---

## 8. Common mistakes

1. **Putting `**` anywhere but last.** Routes are matched in order, and `**` matches
   everything. Put it first and every page is "Page not found".
2. **An empty-path redirect without `pathMatch: 'full'`.** The app fails with
   NG04014. Add `pathMatch: 'full'`.
3. **A leading slash in `path`.** Route paths are `'todos'`, not `'/todos'`. (Links are the
   other way round: `routerLink="/todos"` is absolute, `routerLink="todos"` is relative.)
4. **`href` instead of `routerLink` for in-app links.** It works, but every click reloads the
   whole app and loses its in-memory state.
5. **Forgetting `withComponentInputBinding()`.** Without it, route and query parameters are not
   bound to inputs; a `required` input then never gets a value. Add it to `provideRouter` once.
6. **Treating a parameter as a number.** `:id` is a string. Use
   `input.required({ transform: numberAttribute })`, or compare as strings.
7. **Mismatched names.** `:todoId` in the route and `id` in the component do not meet.
8. **Subscribing to `ActivatedRoute` in `ngOnInit` in new code.** It works, but with input
   binding and `computed` you need neither the lifecycle hook nor the subscription.
9. **Filter, sort and page state only in the component.** Then Back, reload and "send me the
   link" all lose it. Put it in the query string.
10. **Importing a lazy component eagerly.** One `import { TodoDetail } from ...` at the top of an
    eager file puts it back in the main bundle.
11. **Navigating inside a guard and returning `false`.** Return a `UrlTree` instead.
12. **Trusting a guard for security.** It is a convenience for the user; the server must check
    every request.
13. **Forgetting `RouterLink`, `RouterLinkActive` or `RouterOutlet` in `imports`.**
    A missing
   `RouterOutlet` fails the build (`NG8001: 'router-outlet' is not a known element`). A missing
   `RouterLink` is worse: `routerLink="/todos"` is then just an unknown attribute, the build
   succeeds without a word, and the link has no `href` — clicking it does nothing.

---

## 9. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Single-page application (SPA)** | one HTML document; JavaScript swaps the views | every Angular app |
| **Router** | maps the URL to components, and keeps the two in step | `provideRouter(routes)` |
| **Route** | one entry: a path and what to show for it | `{ path: 'todos', component: TodoPage }` |
| **`<router-outlet>`** | the place where the routed component appears | `app.html`, `ConferenceLayout` |
| **`routerLink`** | a link handled by the router, without a reload | `routerLink="/todos"` |
| **`routerLinkActive`** | a CSS class added while the link's route is current | `routerLinkActive="active"` |
| **Redirect** | a route that sends the user to another path | `redirectTo: 'todos'` |
| **`pathMatch`** | `'prefix'` (default) or `'full'` — how much of the URL must match | empty-path redirects |
| **Wildcard route** | `**` — matches any URL; the not-found page | `NotFound`, always last |
| **Route parameter** | a `:name` segment of the path | `todos/:id` |
| **Query parameter** | `?name=value` after the path; optional | `?track=Angular`, `?returnUrl=…` |
| **Component input binding** | route and query parameters arrive as inputs | `withComponentInputBinding()` |
| **`ActivatedRoute`** | the older way to read the current route's parameters | tutorials, older code |
| **Child routes** | routes nested inside a parent route | the conference section |
| **Layout component** | a parent route's component with its own `<router-outlet>` | `ConferenceLayout` |
| **Relative link** | a `routerLink` without a leading `/` | `".."`, `['../speakers', id]` |
| **Lazy loading** | downloading a route's code only when it is first visited | `loadComponent`, `loadChildren` |
| **Chunk** | a separate JavaScript file produced by the build | `conference-routes` |
| **Dynamic import** | `import('...')` — loads a module at run time, returns a promise | every lazy route |
| **Guard** | a function that may allow, refuse or redirect a navigation | `authGuard`, `unsavedChangesGuard` |
| **`canActivate`** | guard run before entering a route | `/stats` |
| **`canDeactivate`** | guard run before leaving a route | `/todos/:id/edit` |
| **`UrlTree`** | the router's representation of an address; returned to redirect | `createUrlTree(['/login'], …)` |
| **Route title** | the browser tab title while the route is active | `title: 'Edit todo'` |

---

## Further reading

- **Angular: Routing overview** — <https://angular.dev/guide/routing>
- **Angular: Define routes** — paths, redirects, wildcards, titles, lazy loading —
  <https://angular.dev/guide/routing/define-routes>
- **Angular: Show routes with outlets** — <https://angular.dev/guide/routing/show-routes-with-outlets>
- **Angular: Navigate to routes** — `routerLink`, `Router.navigate` —
  <https://angular.dev/guide/routing/navigate-to-routes>
- **Angular: Read route state** — parameters, query parameters, input binding —
  <https://angular.dev/guide/routing/read-route-state>
- **Angular: Control route access with guards** —
  <https://angular.dev/guide/routing/route-guards>
- **MDN: History API** — what the router uses under the hood —
  <https://developer.mozilla.org/en-US/docs/Web/API/History_API>
- **MDN: `import()`** — dynamic imports —
  <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import>

To check yourself, try the quizzes in [Quiz/index.html](Quiz/index.html).

---

*Internet Programming · UACS · Lecture 09*
