# Lecture 09: Demos

Class 17 uses five Node scripts. They run Angular's **real** injector from `@angular/core`, outside a browser, so each one is a single file you can edit and run again in seconds. Class 18 uses a small Angular app, the [routing lab](routing-lab/README.md).

```bash
npm install                  # here: @angular/core and @angular/compiler, nothing else
node 01-new-or-inject.ts     # Node 24 runs .ts directly

cd routing-lab
npm install
npm start
```

## Class 17: services and dependency injection

| # | File | Shows | Class 17 notes |
|---|---|---|---|
| 1 | `01-new-or-inject.ts` | The same report written twice: once with `new MovieApi()`, once with `inject(MovieApi)`. Only the second can be given a fake | §1–2 |
| 2 | `02-injector-tree.ts` | A root injector, two panels with their own `providers`, and children of each. Which `TodoStore` (#1, #2, #3) each one gets | §6 |
| 3 | `03-injection-context.ts` | `inject()` in a field initializer works, but in a later method it fails with `NG0203`. Also `runInInjectionContext` (how guards work) and a missing provider (`NG0201`) | §4 |
| 4 | `04-tokens-and-factories.ts` | `InjectionToken` with `useValue`, `useFactory` that calls `inject`, `multi: true`, and `useExisting` | §6 |
| 5 | `05-state-in-a-service.ts` | A signal store shared by an "input" and a "board". It has a read-only view, and its updates create new objects. Last week's bug, where a todo is changed in place, is shown next to it | §5, exercise 1 |

The classes in these files have no `@Service()` decorator, because Node cannot run decorators. Instead, each class gets a provider written out by hand (`{ provide: X, useClass: X, deps: [] }`). Angular builds the same providers from the decorator for you.

## Class 18: routing

The [routing lab](routing-lab/README.md) has nine scenarios, switched with one number in `src/app/scenarios.ts`. Its README has a table of what each scenario shows. `npm test` in the lab checks every claim in that table.

## Suggested order

- **Class 17:** 1 → 3 → 2 → 5 → (directives, in the solution app) → 4 if time allows, otherwise the *Which instance?* quiz
- **Class 18:** lab 1 → 2 → 3 → 4 → 5 → 6 → 7 (compare with 3) → 8 → 9 → the *Which page?* quiz

## Things worth saying

- **Demo 1:** `Report` does not change between the two runs; only the injector's configuration does. That is what "inversion of control" means. Lecture 05's tests swapped in a fake `fetch` in the same way.
- **Demo 2:** before running it, ask "how many stores will be created?" Nothing is created until someone asks for it. The page with no providers gets the root's store, and the board inside panel A gets A's.
- **Demo 3:** cover the output, then ask which of the four calls fail. `inject()` works only while Angular is creating something. This is why it goes in field initializers, and why a guard can call it: the router lends the guard an injector.
- **Demo 4:** change `API_URL` and run it again. Every service that asks for it gets the new value, and none of them changed. Interceptors (Lecture 10) are collected with the same `multi: true`.
- **Demo 5:** the last two lines show the bug. The todo says `done = true` while the counter still says 0. The signal received the same array again, so it saw no change.
- **Lab:** before each click, ask the question shown in the yellow bar. Route order and `pathMatch` are the mistakes students will make in the homework, so seeing them fail now is worth the time.
