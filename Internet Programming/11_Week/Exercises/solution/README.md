# Lecture 11 — Solutions

An Angular 22.3 app with all six exercises, against Lecture 10's json-server data (users and posts). It was created with `ng new solution --prefix uacs --ai-config claude-code` (CLI 22.3.0).

```bash
npm install
npm start              # json-server (:3000) and the app (:4200) together; npm run app = the app only
npm test               # 35 tests
npm run mutate         # exercise 3: plant six bugs, see which tests notice (about 2 minutes)
npm run api:reset      # throw away the changes made through the app
```

| Page | Exercise | Files | What it shows |
|---|---|---|---|
| `/register` | 1 | `registration/registration.ts/.html`, `registration-schema.ts`, `shared/field-errors.ts/.html` | Signal Forms:<ul><li>a schema with messages</li><li>a cross-field rule (`validate` + `valueOf`)</li><li>"username taken" (`validateHttp` + `debounce`)</li><li>`<form [formRoot]>` + `submission.action`</li><li>errors only after `touched`</li><li>the password is **not** sent</li></ul> |
| `/register-reactive` | 1.6 | `legacy/registration-reactive.ts/.html` | The same form with reactive forms, as an assistant typically writes it: `FormBuilder`, `Validators`, a group validator, an async validator with `timer` + `switchMap` |
| `/posts`, `/posts/:id/edit` | 2 | `posts/post-list.*`, `posts/post-edit.*`, `posts/post-schema.ts`, `shared/unsaved-changes.ts` | Loading into a `linkedSignal` copy; `PATCH` in the server's shape; `reset()` before navigating; Lecture 09's guard reused unchanged; `beforeunload` |
| — | 3 | `stats/post-stats.ts`, `post-stats.ai.spec.ts`, `post-stats.spec.ts`, `scripts/mutate.mjs` | Weak tests vs strong tests, measured by planting bugs |
| `/accessibility` | 4 | `accessibility/signup-before.*`, `signup-after.*`, `accessibility.spec.ts` | A newsletter box before and after an audit; axe-core in the tests |
| `/defer` | 5 | `defer/defer-page.*`, `defer/likes-chart.*` | `@defer (on viewport)` with placeholder / loading / error; its own lazy chunk |
| `/ai-feature` | 6 | `ai-feature/post-search.*`, `ai-feature/REVIEW.md` | A feature written as an assistant might, and a review of it. **Do not copy this code.** |

## Shared pieces

- `data/`: the client model (`models.ts`), the server's shapes and the mappers both ways (`dto.ts`, as in Lecture 10), `UserApi` and `PostApi` (writes), and `api.ts` (the URL).
- `app.config.ts`: `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })`. Signal Forms add no CSS classes by themselves; this restores `ng-invalid`, `ng-touched`… so one stylesheet fits both versions of exercise 1.
- `server/`: json-server's seed and `prepare.mjs`, the same as Lecture 10.

## Results worth knowing

- **Exercise 1:** eight behaviour tests (`registration.behaviour.ts`) run against both implementations, so 16 tests pass. The eighth, "does not submit while the username check is still running", was added after a review noticed that Signal Forms' default (`ignoreValidators: 'pending'`) would submit anyway. They use only labels, typing and messages.
- **Exercise 3:** `npm run mutate` gives this result:

  | Bug | AI-style tests | Our tests |
  |---|---|---|
  | total starts at 1 | caught | caught |
  | average of nothing is NaN | survived | caught |
  | sorted the wrong way | survived | caught |
  | tie-break forgotten | survived | caught |
  | sorts the caller's array | survived | caught |
  | months counted from 0 | survived | caught |

  The first version of our tests caught only five. "Sorts the caller's array" survived because an earlier test had already sorted the shared `posts` array, so the "does not reorder" test started from sorted data. A fresh array inside that test fixed it.
- **Exercise 4:** axe in jsdom finds `button-name` and `image-alt` in the "before" box, and nothing in "after". In a real browser on `/accessibility` it also finds `color-contrast` (2.07:1) and `heading-order`, so 4 in total. Either way, it misses the `<div>` button, the placeholder label, the colour-only feedback and the "here" link.
- **Exercise 5:** `ng build` lists `likes-chart` under "Lazy chunk files". In `ng serve --configuration production`, the chunk downloads only when you scroll to the chart.
- **Exercise 6:** three bugs were seen in the browser:
  - the results are always one keystroke late;
  - typing `(` throws `Invalid regular expression`;
  - the likes are sorted as text (93, 9, 7, 64…).

## Testing notes

- `fixture.whenStable()` waits for open HTTP requests (including `validateHttp`'s), so the specs answer them first.
- `whenStable()` does not wait for the code after `await` inside a Signal Forms submission action, so the specs wait about 10 ms after the response.
- `*.behaviour.ts` files are shared test code: `tsconfig.app.json` excludes them and `tsconfig.spec.json` includes them.
