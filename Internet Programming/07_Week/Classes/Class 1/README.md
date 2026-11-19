# Class 13 — Modern Angular

Companion notes for `Class13-ModernAngular.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

**This is where the course changes gear.** For six lectures you wrote JavaScript and
TypeScript by hand: you found elements, listened for events, kept state in an object and
re-rendered the page yourself. From now on a **framework** does most of that work, and you
write the parts that are specific to your application. Almost nothing in Angular is new
JavaScript: it is classes ([Class 11](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md)),
decorators ([Class 08](../../Lecture04/Materials/Class08-AdvancedTypeScript.md#6-decorators-slide-8)),
pure functions and state → render
([Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md)), and HTTP calls
([Class 10](../../Lecture05/Materials/Class10-WebapiFetch.md)), put together in one agreed way.

Everything here was checked on 9 November 2026 with **Angular CLI 22.2.5** and **Node 24.18**.
The project shown in sections 5 and 6 was really generated with that CLI, the build and test
output is the real output, and every component in the notes was compiled with `ng build`.

**Contents**

1. [Why a frontend framework?](#1-why-a-frontend-framework-slide-3)
2. [The frontend landscape](#2-the-frontend-landscape-slide-4)
3. [Why Angular?](#3-why-angular-slide-5)
4. [Angular in 2026](#4-angular-in-2026-slide-6)
5. [Setting up Angular](#5-setting-up-angular-slide-7)
6. [Structure of an Angular application](#6-structure-of-an-angular-application-slide-8)
7. [Components](#7-components-slide-9)
8. [Component lifecycle](#8-component-lifecycle-slide-10)
9. [Old Angular you will still meet](#9-old-angular-you-will-still-meet-slide-11)
10. [Common mistakes](#10-common-mistakes)
11. [Vocabulary](#11-vocabulary)

---

## 1. Why a frontend framework? (slide 3)

### The DOM by hand does not scale

Think back to the midterm, or to the authors table in
[Lecture 06's demo](../../Lecture06/Materials/Demos/05-state-and-render.html). To show a
filterable, sortable table you needed:

- a `state` object with the data, the filters and the sort order;
- pure functions that turn the state into the rows to show;
- a `render` function that throws away the old rows and builds new ones with
  `document.createElement`;
- event listeners on every input that change the state and call `render` again.

That demo is over a hundred lines for **one** table. It works because it follows a discipline:
state in one place, only `render` touches the page. Now imagine fifty screens, ten people
working on them, and a requirement that the page updates only the cells that changed instead
of rebuilding everything. Every team that writes this by hand ends up writing the same
helper functions — and every team writes them differently.

### State → render, done for you

A frontend framework is that discipline turned into a library. You describe **what the page
should look like for a given state** (a template), and the framework does the rest: it builds
the DOM, notices when the state changes, and updates only the parts of the page that depend on
it. What you did by hand in `render()` disappears from your code.

| By hand (Lecture 06 demo) | With Angular |
|---|---|
| `const state = { … }` | fields on a component class, usually **signals** |
| `render()` rebuilds the table | the framework updates what changed |
| `document.createElement("tr")` in a loop | `@for (author of rows(); track author.name) { <tr>…</tr> }` |
| `input.addEventListener("input", …)` | `(input)="…"` in the template |
| `visibleRows(state)` | `computed(() => …)` |

### Components, solved problems, shared conventions

Instead of one big page with one big `render`, the page is split into **components**: small,
self-contained pieces with their own template, styles and logic — a search box, a table, a
row — each built, tested and reused on its own. Every real application also needs
**routing**, **forms**, **HTTP** and **tests**; a framework solves each of these once.

And a framework is an **agreement**: any Angular developer can open any Angular project and
know where the routes are and how a component gets its data. In 2026 that matters for AI tools
too — an assistant working in a project with strong conventions produces code that fits
([Class 14](Class14-DevelopingWithAI.md)).

---

## 2. The frontend landscape (slide 4)

There are many frontend frameworks. The four families you will hear about:

| | What it is | Typical feel |
|---|---|---|
| **React** | a **library** for building UIs from components (JSX) | small core; you choose routing, forms, state, data fetching from many competing packages |
| **Vue** | a **progressive** framework | easy to start with, can grow into a full framework; templates close to plain HTML |
| **Svelte**, **Solid** | **compile-time** frameworks with **fine-grained reactivity** | the compiler turns your components into small, direct DOM updates |
| **Angular** | a **full framework**, "batteries included", **TypeScript first** | one official way to do routing, forms, HTTP, testing and building |

React is the most widely used, and the most "choose your own adventure": two React projects
can look nothing alike. Angular is the opposite: two Angular projects usually look very
similar, which is why it is popular in large companies and long-lived enterprise systems.

**The ideas carry over.** Components, one-way data flow, state → render, reactive values that
update the page when they change — every modern framework has them, under slightly different
names. Angular's **signals**, for example, are the same idea as Solid's signals, Vue's `ref`
and Svelte's runes. Learn the ideas properly in one framework and the second one takes weeks,
not months.

---

## 3. Why Angular? (slide 5)

- **Full-featured.** Router, forms, HTTP client, testing, build tools, a CLI that generates
  code — all from the Angular team, all released together, all on the same version number.
- **TypeScript everywhere.** Angular is written in TypeScript and a new project is created
  with `--strict` on by default. Everything from Lectures 04–06 applies directly.
- **Components, services and dependency injection.** Components draw the page; **services**
  hold logic and data that several components share (for example "talk to the authors API");
  **dependency injection** (DI) hands each component the services it needs. A service with
  `providedIn: 'root'` is exactly the **Singleton** pattern from
  [Class 11, section 7](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#7-design-patterns-slide-8).
- **Signals.** A simple, explicit model of reactive state (section 4).
- **Predictable releases.** One major version a year, with a published schedule and
  automated migrations (`ng update`) that rewrite your code for most breaking changes.
- **First-class AI tooling.** The Angular team ships official rules files for AI assistants
  and an MCP server built into the CLI (section 5, and [Class 14](Class14-DevelopingWithAI.md)).

Angular also has a history you should know about, because you will find it online. The first
version, **AngularJS** (2010), was a different framework written in plain JavaScript. In 2016
it was rewritten from scratch as **Angular** (version 2, then 4, 5, …). AngularJS is dead; if a
tutorial uses `$scope` or `ng-controller`, close it.

---

## 4. Angular in 2026 (slide 6)

Angular changed more between 2023 and 2026 than in the six years before. The "modern Angular"
of this course is what you get from a new project today.

### Angular 22

**Angular 22** was released on **3 June 2026**; the current version is 22.2.x. Major versions
are now **yearly**, so the next one, Angular 23, is expected around **June 2027**
(<https://angular.dev/reference/releases>). Angular 22 needs Node `^22.22.3 || ^24.15.0 ||
>=26` and TypeScript 6.0.

### Standalone — no NgModules

Components used to be registered in an `NgModule` before they could be used. Now each
component lists what it uses in its own `imports` array. **Standalone** is the default, and
`ng new` creates no modules at all.

### Signals — `signal`, `computed`, `effect`

A **signal** is a value wrapped so that Angular knows who reads it:

```ts
import { signal, computed, effect } from '@angular/core';

const count = signal(0);                         // a writable signal
const doubled = computed(() => count() * 2);     // derived, read-only, recalculated when count changes

effect(() => console.log(`count is ${count()}`)); // runs again whenever count changes

count.set(5);                 // replace the value
count.update((c) => c + 1);   // compute the new value from the old one
console.log(doubled());       // 12 — read a signal by calling it
```

(`effect` must be created inside a component or service — section 8 shows where.)

Three things to notice. You **read** a signal by calling it: `count()`. You **change** it
only through `set` or `update` — no direct assignment, which is the immutability discipline
of [Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda).
And `computed` is the `visibleRows(state)` pure function from the Lecture 06 demo, except that
Angular remembers its result and only re-runs it when one of the signals it read has changed.

### Zoneless, OnPush by default

How does Angular know when to update the page? For years the answer was **zone.js**, a library
that patched every browser API (`setTimeout`, `addEventListener`, `fetch`, …) so that after
*anything* asynchronous happened, Angular re-checked *every* component. Simple, but slow and
magical.

Modern Angular is **zoneless**: there is no zone.js in a new project (check `package.json` —
it is not there). Angular updates the page when a **signal** read by a template changes, when
a template event fires, or when an input changes. And since **v22**, components are **OnPush**
by default: Angular only re-checks a component when one of those things happens to *it*.
The practical rule is short: **keep state that the template shows in signals.** Section 10
shows what happens if you don't.

### Built-in control flow

Templates have `@if`, `@for` and `@switch` blocks, built into the template language:

```html
@if (authors().length === 0) {
  <p>No authors yet.</p>
} @else {
  <ul>
    @for (author of authors(); track author.name) {
      <li>{{ author.name }}</li>
    }
  </ul>
}
```

`track` tells Angular how to recognise the same item between renders, so that it can move or
update existing `<li>` elements instead of recreating them all.

### Vitest and esbuild/Vite

Tests run with **Vitest** (default since v21, replacing Karma and Jasmine). Builds use
**esbuild**, and the development server uses **Vite**. You never configure either directly:
the Angular CLI does.

---

## 5. Setting up Angular (slide 7)

### Node.js

Angular 22 needs Node **22.22+** or **24.15+**. Check with `node --version`. If it is older,
install the current LTS from <https://nodejs.org>.

### The Angular CLI

The **Angular CLI** (`ng`) creates projects, runs the dev server, builds, tests and generates
code. Two ways to run it:

```bash
npm install -g @angular/cli    # install once, globally; then use "ng ..."
npx @angular/cli new my-app    # or run it without installing
```

Inside a project you do not need the global install: the project has its own copy in
`node_modules`, and `npm start`, `npm test` and `npx ng …` use it.

### `ng new`

```bash
ng new my-app
```

asks a few questions — which stylesheet format, whether to enable server-side rendering, and
**which AI tools you use** — then creates the folder, writes the files and runs
`npm install` (this takes a minute or two). The AI-tools answer decides which rules and MCP
configuration files are generated: `AGENTS.md`, `CLAUDE.md`, `.vscode/mcp.json` and so on.
[Class 14](Class14-DevelopingWithAI.md) explains them.

You can answer the questions on the command line instead. The project in these notes was
created with:

```bash
npx @angular/cli@22 new first-app --defaults --ai-config=vscode --style=css --ssr=false --skip-git
```

The options worth knowing (from `ng new --help`):

| Option | Values | Default / meaning |
|---|---|---|
| `--style` | `css`, `less`, `sass`, `scss`, `tailwind` | stylesheet format |
| `--ai-config` | `claude-code`, `cursor`, `gemini-cli`, `none`, `open-ai-codex`, `vscode` | which AI rules / MCP files to generate |
| `--ssr` | | server-side rendering; we keep it off for now |
| `--test-runner` | `karma`, `vitest` | default `vitest` |
| `--file-name-style-guide` | `2016`, `2025` | default `2025` (section 7) |
| `--zoneless` | | zoneless change detection (the default) |
| `--standalone` | | default `true` |
| `--strict` | | default `true` |
| `--inline-template`, `--inline-style` | | template / styles inside the `.ts` file |
| `--minimal` | | no test files or tooling, for experiments |
| `--skip-tests`, `--skip-git` | | no `.spec.ts` files / no `git init` |

### `ng serve` · `ng build` · `ng test` · `ng generate`

```bash
cd first-app
ng serve          # dev server on http://localhost:4200, reloads when you save
```

`ng serve` (alias `ng s`, also `npm start`) builds the application into memory and serves it.
Leave it running while you work; every save rebuilds and refreshes the browser. `--port`
changes the port, `--open` opens the browser.

```bash
ng build
```

```
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-….js           | main          | …         | …
                    | Initial total | 217.09 kB |                59.66 kB

Application bundle generation complete. [4.5 seconds]
```

`ng build` produces an optimised production build in `dist/first-app/browser/` — plain HTML,
JavaScript and CSS that any static web server can host
([Lecture 01, Class 01](../../Lecture01/Materials/Class01-Introduction.md)). The whole Angular
starter page, framework included, is about 60 kB over the network.

```bash
ng test --watch=false
```

runs the unit tests with Vitest (5.0.5 here): 1 test file, 2 tests, both passing. Without
`--watch=false` it keeps running and re-runs the tests when you save.

```bash
ng generate component author-list    # short: ng g c author-list
ng generate service authors          # short: ng g s authors
```

`ng generate` writes new files that follow the conventions. The component command creates
`src/app/author-list/author-list.ts`, `.html`, `.css` and `.spec.ts`. The service command
creates `src/app/authors.ts`:

```ts
import { Service } from '@angular/core';

@Service()
export class Authors {
}
```

`@Service()` is new and stable in v22: it means the same as the older
`@Injectable({ providedIn: 'root' })` — one shared instance for the whole application.

---

## 6. Structure of an Angular application (slide 8)

This is the real file list of `first-app`, without `node_modules`:

```
first-app/
├── .editorconfig            editor settings (indentation, line endings)
├── .gitignore
├── .prettierrc              code formatter settings
├── .vscode/
│   ├── extensions.json      recommends the Angular Language Service extension
│   ├── launch.json          "press F5" debugging in VS Code
│   ├── mcp.json             the Angular CLI MCP server, for AI tools (Class 14)
│   └── tasks.json
├── AGENTS.md                rules for AI assistants (Class 14)
├── angular.json             workspace configuration: how to build, serve and test
├── package.json             dependencies and npm scripts
├── README.md
├── tsconfig.json            TypeScript settings shared by app and tests
├── tsconfig.app.json        … for the application
├── tsconfig.spec.json       … for the tests
├── public/
│   └── favicon.ico          files copied to the output as they are
└── src/
    ├── index.html           the one HTML page
    ├── main.ts              the entry point
    ├── styles.css           global styles
    └── app/
        ├── app.ts           the root component: class + metadata
        ├── app.html         its template
        ├── app.css          its styles
        ├── app.spec.ts      its tests
        ├── app.config.ts    application-wide providers
        └── app.routes.ts    the routes
```

### The configuration files

- **`package.json`** — the dependencies are the Angular packages (`@angular/core`, `common`,
  `compiler`, `forms`, `platform-browser`, `router`, all `^22.2.0`), `rxjs` and `tslib`. The
  dev dependencies are the build tools: `@angular/build`, `@angular/cli`,
  `@angular/compiler-cli`, `typescript ~6.0.2`, `vitest` and `jsdom` (a fake browser DOM for
  tests). Note what is **missing**: `zone.js`. The scripts map `npm start` to `ng serve`,
  `npm run build` to `ng build` and `npm test` to `ng test`.
- **`angular.json`** — tells the CLI which *builder* to use for each command:
  `@angular/build:application` for `build`, `@angular/build:dev-server` for `serve`,
  `@angular/build:unit-test` for `test`. It also sets the entry point (`src/main.ts`) and the
  size **budgets** that warn you when the bundle grows too big. You rarely edit it.
- **`tsconfig.json`** — compiler settings, including `"experimentalDecorators": true`. That is
  the **legacy** decorator system from the table in
  [Class 08, section 6](../../Lecture04/Materials/Class08-AdvancedTypeScript.md#6-decorators-slide-8):
  Angular's decorators are the three-parameter kind, not the standard ones you wrote.

### `index.html` and `main.ts`

`src/index.html` is the only HTML page. Its body is one element:

```html
<body>
  <app-root></app-root>
</body>
```

`<app-root>` is not a real HTML element. It is where Angular will put the root component.
`src/main.ts` starts everything:

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)          // start Angular with App as the root component
  .catch((err) => console.error(err));        // it returns a promise (Class 09)
```

### `app.config.ts` — providers

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),   // report uncaught errors through Angular's error handling
    provideRouter(routes)                   // turn on the router with our routes
  ]
};
```

**Providers** configure dependency injection for the whole application. Each
`provideSomething()` function switches on a feature. When you add more features later — a
custom HTTP setup, animations — this is where they go.

### `app.routes.ts`

```ts
import { Routes } from '@angular/router';

export const routes: Routes = [];
```

Empty for now. A route maps a URL path to a component, for example
`{ path: 'authors', component: AuthorList }`. The router shows the matching component where
the template has `<router-outlet />` — which is the last line of `app.html`.

### `app.ts`, `app.html`, `app.css` — the root component

```ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],        // what this template uses: here, <router-outlet>
  selector: 'app-root',           // the tag in index.html
  styleUrl: './app.css',          // styles for this component only
  templateUrl: './app.html',      // the template
})
export class App {
  protected readonly title = signal('first-app');
}
```

`app.html` is a 344-line placeholder page (the Angular logo and some links), with a big comment
at the top saying it "is only a placeholder and can be replaced". The two lines that matter:

```html
<h1>Hello, {{ title() }}</h1>
...
<router-outlet />
```

`{{ title() }}` reads the signal and shows `Hello, first-app`. That is exactly what
`app.spec.ts` tests: it creates the component, waits with `await fixture.whenStable()`, and
checks that the `<h1>` contains `Hello, first-app`. **Delete everything in `app.html` except
`<router-outlet />`** and start your own.

### `AGENTS.md` and `.vscode/mcp.json`

Because we chose `--ai-config=vscode`, the project includes `AGENTS.md`, a page of rules for AI
assistants ("Use signals for state management", "Use native control flow (`@if`, `@for`,
`@switch`)…"), and `.vscode/mcp.json`, which starts `npx -y @angular/cli mcp`. Both are the
subject of [Class 14](Class14-DevelopingWithAI.md). For this class, notice that `AGENTS.md`
is also a good one-page summary of modern Angular style — read it.

---

## 7. Components (slide 9)

A component is four things:

1. **A TypeScript class** — the state and the behaviour
   ([Class 11, section 6](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#6-oop-in-typescript-slide-7)).
2. **A template** — HTML with Angular syntax, showing the state.
3. **Styles** — CSS that applies **only to this component's template**. A `p { color: red }`
   in `author-list.css` does not affect paragraphs anywhere else.
4. **Metadata** — the `@Component` decorator
   ([Class 08, section 6](../../Lecture04/Materials/Class08-AdvancedTypeScript.md#6-decorators-slide-8))
   that turns the class into a component.

### The metadata

| Property | Meaning |
|---|---|
| `selector` | the HTML tag that places the component: `'app-counter'` → `<app-counter />` |
| `imports` | the other components, directives and pipes this template uses |
| `templateUrl` / `template` | the template, in a separate file or inline in backticks |
| `styleUrl` / `styles` | the styles, in a separate file or inline |

Selectors use a prefix (`app-` by default) and a dash, so they can never clash with a real
HTML element.

### A complete component

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: `
    <button (click)="increment()">Clicked {{ count() }} times</button>
    <p>Double that is {{ doubled() }}.</p>
    @if (count() >= 5) {
      <p>That is a lot of clicking.</p>
    }
  `,
})
export class Counter {
  protected readonly count = signal(0);
  protected readonly doubled = computed(() => this.count() * 2);

  protected increment() {
    this.count.update((c) => c + 1);
  }
}
```

To use it, add `Counter` to the parent's `imports` (`imports: [RouterOutlet, Counter]` in
`App`) and put `<app-counter />` in the parent's template.

Compare it with the Lecture 06 demo. There is no `querySelector`, no `addEventListener`, no
`render`. Clicking the button changes the signal; Angular sees that the template read `count()`
and `doubled()`, and updates those two text nodes — nothing else.

`protected` means "the template can use it, other classes cannot"; the template counts as part
of the class. `readonly` stops anyone replacing the signal itself (its *value* still changes
through `set`/`update`).

### Template syntax in one table

| Syntax | Meaning | Example |
|---|---|---|
| `{{ expr }}` | **interpolation** — show a value as text | `{{ count() }}` |
| `[prop]="expr"` | **property binding** — set a DOM property or component input | `[disabled]="count() > 9"` |
| `(event)="stmt"` | **event binding** — run code on an event | `(click)="increment()"` |
| `@if` / `@for` / `@switch` | control flow | section 4 |

### Inputs and outputs

Components talk to each other through **inputs** (data from the parent) and **outputs**
(events to the parent). In modern Angular both are functions:

```ts
import { Component, computed, inject, input, output } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

export interface Author {
  name: string;
  nationality: string;
}

@Component({
  selector: 'app-author-list',
  template: `
    <ul>
      @for (author of visible(); track author.name) {
        <li (click)="selected.emit(author)">{{ author.name }}</li>
      } @empty {
        <li>No authors.</li>
      }
    </ul>
  `,
})
export class AuthorList {
  private readonly http = inject(HttpClient);

  readonly nationality = input('');            // an input, default ''
  readonly selected = output<Author>();        // an output that emits Author objects

  private readonly authors = toSignal(this.http.get<Author[]>('/api/authors'), { initialValue: [] });

  protected readonly visible = computed(() =>
    this.authors().filter((a) => this.nationality() === '' || a.nationality === this.nationality()),
  );
}
```

```html
<app-author-list nationality="Polish" (selected)="onSelected($event)" />
```

An input is a read-only signal: the parent sets it, the child reads it with
`nationality()`, and `visible` recalculates when it changes. `inject(HttpClient)` asks DI for
Angular's HTTP client (it wraps the `fetch`/XHR work from
[Class 10](../../Lecture05/Materials/Class10-WebapiFetch.md) and returns an **Observable**,
which `toSignal` turns into a signal). In Angular 22 `HttpClient` is available everywhere
without extra setup. In a real application the HTTP call would live in a service, not in the
component — that comes next time.

### File names: the 2025 style guide

Older projects named files by type: `app.component.ts`, `author-list.component.ts`,
`authors.service.ts`, and classes `AppComponent`, `AuthorListComponent`. The **2025 style
guide** (the default since v20) drops the suffix: `app.ts` with class `App`,
`author-list.ts` with class `AuthorList`, `authors.ts` with class `Authors`. The folder and the
decorator already say what kind of thing it is. `--file-name-style-guide=2016` brings the old
names back, if a team wants them.

---

## 8. Component lifecycle (slide 10)

Angular creates components, updates them and destroys them (for example when the router
switches to another page, or an `@if` becomes false). It calls special methods at the
important moments; these are the **lifecycle hooks**.

| Moment | Where your code goes | Use it for |
|---|---|---|
| creation | the **constructor** (and field initialisers) | `inject()`, creating signals, `computed`, `effect` |
| inputs are set | **`ngOnInit()`** | work that needs the input values |
| destruction | **`ngOnDestroy()`** | cleanup: timers, subscriptions, listeners |

```ts
import { Component, OnDestroy, OnInit, input } from '@angular/core';

@Component({
  selector: 'app-greeting',
  template: `<p>Hello, {{ name() }}!</p>`,
})
export class Greeting implements OnInit, OnDestroy {
  readonly name = input.required<string>();

  ngOnInit() {                    // reading this.name() in the constructor would throw
    console.log(`Greeting created for ${this.name()}`);
  }

  ngOnDestroy() {
    console.log(`Greeting for ${this.name()} destroyed`);
  }
}
```

`implements OnInit, OnDestroy` is an ordinary TypeScript interface
([Class 11](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#6-oop-in-typescript-slide-7)):
it does not make the hook run — Angular calls `ngOnInit` because it exists — but it makes the
compiler catch a misspelled `ngOnInt`.

`inject()` only works during creation — in the constructor or in a field initialiser, as in
`AuthorList` above. Called later, in a click handler for example, it throws.

### Needed less with signals

With signals, most code that used to live in hooks does not need them:

- **"Recalculate when an input changes"** used to need `ngOnChanges`. Now it is a `computed`
  that reads the input, like `visible` in `AuthorList`.
- **"Do something whenever this value changes"** is an `effect`, created in the constructor.
  Use it for side effects (saving to `localStorage`, logging), never to copy one signal into
  another — that is what `computed` is for.
- **Cleanup** can be registered right where the resource is created, with `DestroyRef`:

```ts
import { Component, DestroyRef, inject, signal } from '@angular/core';

@Component({
  selector: 'app-clock',
  template: `<p>It is {{ now().toLocaleTimeString() }}</p>`,
})
export class Clock {
  protected readonly now = signal(new Date());

  constructor() {
    const id = setInterval(() => this.now.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
```

The timer and the code that stops it sit next to each other, and there is no `ngOnDestroy`
to forget. Forgetting cleanup is a real bug: a component destroyed without `clearInterval`
keeps its timer running forever.

---

## 9. Old Angular you will still meet (slide 11)

Most Angular code in the world was written before 2024. Most tutorials, Stack Overflow answers
and blog posts show it — and so do most AI answers, because that is what the models were
trained on. You need to **recognise** old Angular, and translate it.

| Old | Modern (v22) |
|---|---|
| `@NgModule({ declarations, imports, bootstrap })` | standalone components with their own `imports` |
| `*ngIf`, `*ngFor`, `*ngSwitch` (deprecated since v20) | `@if`, `@for`, `@switch` |
| `@Input() name`, `@Output() x = new EventEmitter()` | `name = input()`, `x = output()` |
| `constructor(private http: HttpClient) {}` | `private readonly http = inject(HttpClient)` |
| `@Injectable({ providedIn: 'root' })` | `@Service()` (both still work) |
| zone.js + `Default` change detection | zoneless + `OnPush` by default |
| plain fields, `this.items = …` | signals, `this.items.set(…)` |
| `ngOnChanges`, `ngOnDestroy` everywhere | `computed`, `effect`, `DestroyRef` |
| `app.component.ts`, `AppComponent` | `app.ts`, `App` |
| `platformBrowserDynamic().bootstrapModule(AppModule)` | `bootstrapApplication(App, appConfig)` |

Here is the `AuthorList` from section 7, written the way a 2020 tutorial would write it:

```ts
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-old-author-list',
  imports: [NgFor],              // in 2020 this would be in an NgModule instead
  template: `
    <ul>
      <li *ngFor="let author of authors" (click)="selected.emit(author)">{{ author.name }}</li>
    </ul>
  `,
})
export class OldAuthorListComponent implements OnInit {
  @Input() nationality = '';
  @Output() selected = new EventEmitter<Author>();

  authors: Author[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.http.get<Author[]>('/api/authors').subscribe((authors) => {
      this.authors = authors.filter((a) => this.nationality === '' || a.nationality === this.nationality);
    });
  }
}
```

It still compiles in Angular 22. **But it does not work.** We tested both versions with the
same fake HTTP response of two authors: the modern `AuthorList` showed 2 items; the old one
showed **0**. The old code relies on zone.js noticing that the HTTP response arrived and
re-checking every component. In a zoneless, OnPush-by-default application nothing tells
Angular that a plain field changed, so the page never updates. The fix is not to add zone.js
back — it is to keep the state in a signal (`authors = signal<Author[]>([])` and
`this.authors.set(…)`), or to write it the modern way.

That is the most important lesson of this slide: **old Angular code is not just
old-fashioned, it can be silently broken in a new project.** When you copy code from a
tutorial or an AI answer, translate it with the table above first. (Telling the AI to do that
for you is exactly what `AGENTS.md` is for — [Class 14](Class14-DevelopingWithAI.md).)

---

## 10. Common mistakes

1. **Forgetting the parentheses on a signal.** `{{ count }}` in a template shows the function,
   not the number; `if (this.count > 5)` compares a function with a number (TypeScript catches
   that one). Read signals with `count()`.
2. **Assigning to a plain field and expecting the page to update.** Section 9. Template state
   goes in signals.
3. **Mutating a signal's value.** `this.items().push(x)` changes the array but the signal still
   holds the same reference, so nothing updates. Use
   `this.items.update((list) => [...list, x])` — the immutable update from
   [Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda).
4. **Using a component without importing it.** `<app-counter />` in a template does nothing
   useful unless `Counter` is in that component's `imports` array. The build reports
   `'app-counter' is not a known element`.
5. **Copying `*ngFor` / `@Input` / `NgModule` code from old tutorials or AI answers** without
   translating it (section 9).
6. **Calling `inject()` outside creation** — in a method or a `setTimeout`. Inject in a field
   or the constructor and keep the reference.
7. **Reading inputs in the constructor.** They are not set until `ngOnInit`; better still, read
   them in a `computed`.

---

## 11. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Component** | class + template + styles + `@Component` metadata | `App`, `Counter` |
| **Template** | the HTML of a component, with Angular syntax | `app.html` |
| **Selector** | the tag that places a component | `app-root` |
| **Signal** | a reactive value, read by calling it | `signal('first-app')` |
| **`computed`** | a signal derived from other signals | `visible` |
| **`effect`** | code that re-runs when the signals it reads change | section 8 |
| **Input / output** | data into a component / events out of it | `input('')`, `output<Author>()` |
| **Change detection** | how Angular decides what to update on the page | section 4 |
| **Zoneless** | change detection without zone.js, driven by signals and events | v21+ default |
| **OnPush** | only re-check a component when its signals, inputs or events change | v22 default |
| **Control flow** | `@if`, `@for`, `@switch` in templates | section 4 |
| **Standalone** | a component that declares its own `imports`, without an NgModule | every v22 component |
| **NgModule** | the old way of grouping components | section 9 |
| **Service** | a class holding shared logic or data | `@Service()` |
| **Dependency injection** | Angular creating services and handing them to whoever asks | `inject(HttpClient)` |
| **Provider** | configuration telling DI what to create | `provideRouter(routes)` |
| **Lifecycle hook** | a method Angular calls at a moment in a component's life | `ngOnInit`, `ngOnDestroy` |
| **`DestroyRef`** | lets you register cleanup during creation | `Clock` |
| **Bootstrap** | start the application with a root component | `bootstrapApplication` |

---

## Further reading

- **angular.dev** — the official documentation and tutorials; everything there is modern
  Angular — <https://angular.dev>
- **Angular: Essentials** — a short guided tour of components, signals and templates —
  <https://angular.dev/essentials>
- **Angular: Signals guide** — <https://angular.dev/guide/signals>
- **Angular: Release schedule and support** — <https://angular.dev/reference/releases>
- **Angular: Style guide** — the 2025 naming conventions —
  <https://angular.dev/style-guide>
- **Angular: Update guide** — what changed between any two versions, for when you meet old
  code — <https://angular.dev/update-guide>

---

*Internet Programming · UACS · Lecture 07*
