# Lecture 08

Components in depth — templates, bindings, child components, pipes — and **signals**, the way
Angular 22 keeps the page in step with your state.

## Materials

| File | What it is |
|---|---|
| [Class15-ComponentsTemplates.pptx](Materials/Class15-ComponentsTemplates.pptx) | Slides — components and templates |
| [Class15-ComponentsTemplates.md](Materials/Class15-ComponentsTemplates.md) | **Companion notes** — bindings, control flow, inputs and outputs, content projection, pipes, styling, reviewing templates |
| [Class16-Signals.pptx](Materials/Class16-Signals.pptx) | Slides — signals |
| [Class16-Signals.md](Materials/Class16-Signals.md) | **Companion notes** — signal, computed, linkedSignal, effect, change detection |
| [Exercises08.pptx](Materials/Exercises08.pptx) | Slides — the exercise list |
| [Quiz/](Materials/Quiz/index.html) | Two quizzes: **What's the value?** (signals) and **Will it build?** (templates) |

Everything in the notes and quizzes was checked against Angular 22.2: the signal answers by
running them with the real `@angular/core`, the template answers by compiling them.

## Exercises

- [`Exercises/Exercises08-Tasks.md`](Exercises/Exercises08-Tasks.md) — the six exercises in detail,
  with hints
  1. a counter — `signal` and `computed`
  2. a todo list — immutable updates, `@for`, `effect` for `localStorage`
  3. a star rating — `input`, `output`, `model` and `[( )]`
  4. a sortable, filterable table — Lecture 06's demo 5, rebuilt with `computed`
  5. custom pipes — `plural` and `summary`, with tests
  6. the midterm, in Angular (homework) — with the dry run's real, messy data
- [`Exercises/solution/`](Exercises/solution/README.md) — an Angular 22 app with every solution,
  one route per exercise, and Vitest tests for the pipes and the midterm rules

```bash
cd Exercises/solution
npm install
npm start          # http://localhost:4200
npm test
```

## The quizzes

Open `Materials/Quiz/index.html` (from disk works).

- **What's the value?** — 12 snippets with `signal`, `computed`, `linkedSignal` and `untracked`.
  Two of them are the `Hello` component from Lecture 07's class. The page shows the code without
  running it; `node verify.mjs` runs every snippet with the real `@angular/core` (run
  `npm install` in `Exercises/solution` first).
- **Will it build?** — 8 template snippets of the kind AI tools write. Some fail to build; some
  build with only a warning and then quietly show the wrong thing.

## Topics covered

**Class 15** — interpolation, property, event and two-way binding · `[class.x]` and `[style.x]` ·
`@if`, `@for` with `track` and `@empty`, `@switch`, `@let` · strict template checking ·
`input()`, `input.required()`, `output()`, `model()` · `<ng-content>` and named slots · built-in
and custom pipes · scoped styles and `:host` · reviewing a generated template

**Class 16** — why Angular needs to know when state changes · `signal`, `set`, `update`,
`asReadonly` · `computed`: lazy and memoized · `linkedSignal` · `effect` for side effects only ·
signals in templates · zoneless change detection and OnPush by default · common mistakes

## Builds on earlier lectures

- State → pure functions → render, by hand in
  [Lecture 06's demo 5](../Lecture06/Materials/Demos/05-state-and-render.html) — here, signals
  are the state, `computed` the pure functions, and Angular renders
- `computed` is memoization ([Lecture 06, Class 12](../Lecture06/Materials/Class12-FunctionalJavaScript.md));
  immutable updates are why signals notice changes
- The comparator factory `by(key, ascending)` and the pluralised summary come straight from
  [Lecture 06's exercises](../Lecture06/Exercises/Exercises06-Tasks.md) and the midterm
- Lecture 07's "Loading…" bug is the reason signals exist: in a zoneless app, a plain field
  changing tells Angular nothing
