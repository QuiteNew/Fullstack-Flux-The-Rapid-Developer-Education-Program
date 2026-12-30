# Lecture 11

**Forms** first: Signal Forms for new code, and reading the reactive forms that most existing code (and most AI answers) use. Then **quality**: tests that really catch bugs, accessibility, performance with `@defer`, and reviewing code an AI assistant wrote.

## Materials

| File | What it is |
|---|---|
| [Class21-Forms.pptx](Materials/Class21-Forms.pptx) | Slides: forms in Angular |
| [Class21-Forms.md](Materials/Class21-Forms.md) | **Companion notes**: the three form APIs, Signal Forms (`form`, `[formField]`, schemas, rules, async rules, submission), saving and unsaved changes, reading reactive forms |
| [Class22-QualityAndReview.pptx](Materials/Class22-QualityAndReview.pptx) | Slides: testing, accessibility and reviewing AI code |
| [Class22-QualityAndReview.md](Materials/Class22-QualityAndReview.md) | **Companion notes**: what makes a test good, mutation testing, AI-written tests, accessibility and its tools, `@defer`, the review checklist |
| [Exercises11.pptx](Materials/Exercises11.pptx) | Slides: the exercise list |
| [Demos/](Materials/Demos/README.md) | A **forms lab** (one form, three APIs, the state live), plus a guide to the solution pages used as demos in Class 22 |
| [Quiz/](Materials/Quiz/index.html) | Two quizzes: **Which form API is this?** and **Would a test catch it?** (every snippet runs in the page) |

Checked against Angular 22.3 (`@angular/forms` 22.3.2):
- the Signal Forms API against its type definitions and the solution's 35 tests;
- the quiz answers by running them (`node Materials/Quiz/verify.mjs`);
- the accessibility and `@defer` claims in a real browser.

## Exercises

- [`Exercises/Exercises11-Tasks.md`](Exercises/Exercises11-Tasks.md): the six exercises in detail, with hints:
  1. a Signal Form: registration, with a cross-field rule, a "username taken" check and submission. Then **1.6**: the same form from an AI, in reactive forms, translated to Signal Forms with the same tests green
  2. an edit form: load, edit a copy, `PATCH`, the unsaved-changes guard, `beforeunload`
  3. tests by AI: read them, plant bugs, see which survive (`npm run mutate`)
  4. an accessibility audit: keyboard, Lighthouse, axe in the tests, and what tools miss
  5. `@defer`: a chart that loads when you scroll to it
  6. review an AI feature (homework), against the checklist
- [`Exercises/solution/`](Exercises/solution/README.md): an Angular 22 app with every solution, 35 tests, Lecture 10's json-server backend, a mutation script, and a model review (`REVIEW.md`)

```bash
cd Exercises/solution
npm install
npm start          # json-server (:3000) and the app (:4200)
npm test
npm run mutate     # exercise 3 (about 2 minutes)
```

## Topics covered

**Class 21:**
- template-driven, reactive and Signal Forms
- `form()`, `[formField]`, `<form [formRoot]>`
- field state: `value`, `valid`, `touched`, `dirty`, `errors`, `pending`, `submitting`
- schemas: `required`, `email`, `minLength`, `pattern`, `validate`; cross-field rules with `valueOf`
- `validateHttp` + `debounce`
- submission and server errors
- errors only after `touched`; `aria-describedby`
- an edit copy with `linkedSignal`; `dirty`, `reset`, the guard, `beforeunload`
- reading `FormGroup`, `Validators`, `valueChanges`

**Class 22:**
- why tests; Vitest, TestBed, `HttpTestingController`
- behaviour tests that survive a rewrite
- AI-written tests and mutation testing
- semantic HTML, labels, names, keyboard, contrast; axe and Lighthouse, and their limits
- `@defer` and its triggers; lazy chunks; `NgOptimizedImage`
- the review checklist, and the Web Codegen Scorer

## Builds on earlier lectures

- Lecture 08's todo bug came from `[(ngModel)]` changing an object in place. Signal Forms keep the model in a signal you own.
- Lecture 09's `unsavedChangesGuard` works unchanged with Signal Forms: `dirty()` is `form().dirty()`.
- Lecture 10:
  - `httpResource` + `parse` loads the post;
  - server shape vs client shape now works in both directions (a new user is sent without the password, and likes are sent as text);
  - `validateHttp` cancels outdated checks the way `switchMap` did;
  - json-server is the backend again.
- Lecture 05's fake-`fetch` checks were tests; Class 22 asks how to know whether tests are any good.
