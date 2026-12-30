# Lecture 09

Where state lives, and how the app is organised: **services** and **dependency injection**,
**directives** — and **routing**, which turns one page into an app with addresses you can
bookmark, share and go back to.

## Materials

| File | What it is |
|---|---|
| [Class17-ServicesDI.pptx](Materials/Class17-ServicesDI.pptx) | Slides — services and dependency injection |
| [Class17-ServicesDI.md](Materials/Class17-ServicesDI.md) | **Companion notes** — services, DI, `inject()`, providers and scope, directives |
| [Class18-Routing.pptx](Materials/Class18-Routing.pptx) | Slides — routing |
| [Class18-Routing.md](Materials/Class18-Routing.md) | **Companion notes** — routes, navigation, parameters as inputs, nested and lazy routes, guards |
| [Exercises09.pptx](Materials/Exercises09.pptx) | Slides — the exercise list |
| [Demos/](Materials/Demos/README.md) | Class demos: five Node scripts that run Angular's real injector, and a **routing lab** app with nine route tables to switch between |
| [Quiz/](Materials/Quiz/index.html) | Two quizzes: **Which instance?** (dependency injection) and **Which page?** (routing) |

Checked against Angular 22.2: the DI answers by running them with the real `@angular/core`
(`node Materials/Quiz/verify.mjs`, after `npm install` in `Exercises/solution`), the routing
answers by tests in the solution app (`route-quiz.spec.ts`).

## Exercises

- [`Exercises/Exercises09-Tasks.md`](Exercises/Exercises09-Tasks.md) — the six exercises in detail,
  with hints
  1. a data service — starting from a bug in last week's todo list
  2. two directives — auto-focus and highlight
  3. routes — list, detail, not found
  4. route parameters as component inputs
  5. lazy loading and guards — unsaved changes, and a pretend login
  6. a conference schedule (homework) — a lazy section with its own child routes
- Starting points for class. Each README has the steps, the experiments to try, and the questions to discuss:
  - [`Exercises/exercise-one/`](Exercises/exercise-one/README.md): exercise 1. Last week's todo list, bug included
  - [`Exercises/exercise-two/`](Exercises/exercise-two/README.md): exercise 2. A page ready for the two directives
  - [`Exercises/exercise-three/`](Exercises/exercise-three/README.md): exercises 3–5. The store and the pages are ready; the routes, inputs and guards are left to write
- [`Exercises/solution/`](Exercises/solution/README.md): an Angular 22 app with every solution
  and 26 tests

```bash
cd Exercises/solution
npm install
npm start          # http://localhost:4200
npm test
```

## Topics covered

**Class 17** — why services · dependency injection and inversion of control · `@Service()` and
`@Injectable({ providedIn: 'root' })` · `inject()` and injection contexts · state in a service:
a private signal, a read-only view, immutable methods · root and component providers,
`InjectionToken` · attribute directives, the `host` object, `inject(ElementRef)` · structural
directives versus built-in control flow

**Class 18** — single-page applications and why the URL still matters · routes, redirects, `**`
and titles · `<router-outlet>`, `routerLink`, `routerLinkActive`, `Router.navigate` · route and
query parameters as inputs with `withComponentInputBinding()` · nested routes and layouts ·
`loadComponent` and `loadChildren` · functional `canActivate` and `canDeactivate` guards,
redirecting with a `UrlTree`

## Builds on earlier lectures

- Lecture 08's todo list had a bug: a child changed a todo in place, and the counters in the
  parent never noticed. Moving the state into one service with immutable updates is the fix
- A service with `providedIn: 'root'` is the Singleton pattern, and DI is the Factory pattern —
  [Lecture 06, Class 11](../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md)
- Swapping a real dependency for a fake is what the fake `fetch` did in
  [Lecture 05's checks](../Lecture05/Exercises/Group1/Exercises05-Tasks.md)
- A filter in the URL — `?track=Angular` — is a query string, like the ones you built with
  `URLSearchParams` in Lecture 05; now the router reads it for you
