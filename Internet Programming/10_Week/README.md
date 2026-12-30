# Lecture 10

**Observables**: first in general, as a way to think about values that arrive over time, and then in Angular, where they meet signals, HttpClient and resources.

## Materials

| File | What it is |
|---|---|
| [Class19-Observables.pptx](Materials/Class19-Observables.pptx) | Slides: understanding observables |
| [Class19-Observables.md](Materials/Class19-Observables.md) | **Companion notes**: observables vs promises, creating and subscribing, operators, the four kinds of mapping, combining, hot and cold, subjects, errors, and the browser's native `Observable` |
| [Class20-AngularObservables.pptx](Materials/Class20-AngularObservables.pptx) | Slides: observables in Angular |
| [Class20-AngularObservables.md](Materials/Class20-AngularObservables.md) | **Companion notes**: HttpClient and interceptors, subscribing safely, `toSignal` / `toObservable`, `resource` / `rxResource` / `httpResource`, the search box twice, errors |
| [Exercises10.pptx](Materials/Exercises10.pptx) | Slides: the exercise list |
| [Demos/](Materials/Demos/README.md) | Class demos: Node scripts that draw real timings as marble diagrams, and a **search lab** app where you can switch between `switchMap`, `mergeMap`, `concatMap` and `exhaustMap` against a slow pretend server |
| [Quiz/](Materials/Quiz/index.html) | Two quizzes: **What does it emit?** (RxJS; every snippet runs right in the page) and **Signal or observable?** (choosing the tool; `toSignal`) |

Checked against RxJS 7.8.2 and Angular 22.3:
- the quiz answers by running every snippet (`node Materials/Quiz/verify.mjs`, after `npm install` in `Exercises/solution`);
- the notes' examples by running them;
- the Angular behaviour by the solution's tests.

## Exercises

- [`Exercises/Exercises10-Tasks.md`](Exercises/Exercises10-Tasks.md): the six exercises in detail, with hints:
  1. observable basics: `of`, `from`, `interval`, `new Observable`, unsubscribing
  2. operators: Lecture 06's report as an observable pipeline
  3. four kinds of mapping on the same timed input
  4. HttpClient in a service, shown with `toSignal`, with a custom operator, an interceptor, and a client model mapped from the server's shape
  5. `httpResource`: loading, error, empty, idle and reloading; then writing with `POST` / `DELETE` to json-server; text `likes` and dates mapped to numbers and `Date`s
  6. search as you type (homework): the Chuck Norris API from Lecture 05, built with RxJS and with signals
- [`Exercises/solution/`](Exercises/solution/README.md): exercises 1–3 as self-checking Node scripts; exercises 4–6 as an Angular app with 25 tests, and a local **json-server** backend

```bash
cd Exercises/solution
npm install
node node/exercise-03.ts
npm run api        # json-server at http://localhost:3000 (second terminal)
npm start          # http://localhost:4200 (the search pages need the internet)
npm test
```

## Topics covered

**Class 19:**
- callbacks, promises and observables: one value or many, eager or lazy, cancellable or not
- `new Observable`, teardown, `subscribe`, `unsubscribe`
- `of`, `from`, `interval`, `timer`, `fromEvent`
- `pipe` and operators: `map`, `filter`, `tap`, `take`, `takeUntil`, `debounceTime`, `distinctUntilChanged`, `scan`
- `switchMap`, `mergeMap`, `concatMap`, `exhaustMap`
- `combineLatest`, `merge`, `forkJoin`, `zip`
- cold and hot, `share`, `Subject`, `BehaviorSubject`, `ReplaySubject`
- errors end a stream: `catchError`, `retry`, `finalize`
- marble diagrams
- the native `Observable` in Chrome and Edge

**Class 20:**
- where Angular uses observables
- `provideHttpClient`, `HttpClient.get<T>` / `post` / `delete`, functional interceptors
- json-server: a real REST backend from a JSON file
- the `async` pipe and `takeUntilDestroyed`
- `toSignal`, `toObservable`: values now in signals, events over time in observables
- `resource`, `rxResource`, `httpResource`, and their statuses
- a search box: `debounceTime` → `distinctUntilChanged` → `switchMap`, and the same with `debounced()` + `httpResource`
- where `catchError` goes

## Builds on earlier lectures

- Lecture 05 used callbacks and promises for one value. Observables handle **many values over time**, and they can be cancelled without an `AbortController`.
- Lecture 05's exercise 6.7, "only the latest search counts", is `switchMap`. Its loading, error and empty states return in exercises 4–6.
- Lecture 06's Observer pattern is what an observable is. Its `pipe` of small pure functions is how operators are chained, and exercise 2 reuses its report helpers unchanged.
- Lecture 08's signals hold **values now**, and observables carry **events over time**. `toSignal` and `toObservable` connect the two.
- Lecture 09's services and `inject()` hold the HttpClient calls. Interceptors are collected by DI too, and `toSignal` needs an injection context, like `inject()`.
