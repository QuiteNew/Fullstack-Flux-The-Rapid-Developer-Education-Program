# Internet Programming — Exercises #11

Detailed tasks for the six exercises in `Exercises11.pptx`.

These exercises practise Classes 21 and 22: forms (mostly Signal Forms, plus reading the older reactive forms), then testing, accessibility, performance, and reviewing what an AI assistant writes. Keep the notes open: `Class21-Forms.md` and `Class22-QualityAndReview.md` in `Lecture11/Materials`.

**Ground rules**

- **One app for everything:** a fresh `ng new exercises11`, with `provideHttpClient()` in `app.config.ts`.
- **The backend is Lecture 10's json-server, with the same data:**
  - `npm install -D json-server concurrently`;
  - copy [`solution/server/`](solution/server) (`db.seed.json` and `prepare.mjs`);
  - copy the `start`, `app`, `api` and `api:reset` scripts from [`solution/package.json`](solution/package.json).

  `npm start` then starts both servers: json-server on port 3000 and the app on port 4200. `npm run app` starts only the app.
- **Templates go in their own `.html` files.** The CLI's `CLAUDE.md` says "prefer inline templates": change that line (see the solution's `CLAUDE.md`).
- **New forms use Signal Forms** (`@angular/forms/signals`). Reactive forms appear in exercise 1.6 for **reading and translating**, not for new code.
- **AI is allowed**, and exercises 3 and 6 are *about* it. Check what it writes against the notes, especially:
  - `FormGroup` where you asked for Signal Forms;
  - `any`;
  - `subscribe()` in components;
  - tests that only check `toBeTruthy()`.
- The solutions are in [`solution/`](solution/README.md). Try first.

---

## Exercise 1 — A Signal Form

**Practises:** `form()`, `[formField]`, `<form [formRoot]>`, a schema, built-in and custom rules, cross-field rules, async rules, submission.

Build a **registration form** that sends a new user to json-server (`POST /users`).

### 1.1 — The model and the form

- A model signal holding `{ name, username, email, city, password, confirmPassword }`, all strings.
- `form(model)`.
- One `<input [formField]="form.name">` per field, each with a real `<label>`.

Type in a field and watch the model change: show `form().value()` in a `<pre>` while you build.

### 1.2 — The rules

Put the rules in a **schema**: `schema<Registration>((p) => { … })`, in its own file next to the model.

| Field | Rules |
|---|---|
| name | required |
| username | required; 3–15 letters, digits or `_` (`pattern`) |
| email | required; `email` |
| city | required |
| password | required; at least 8 characters; at least one digit |
| confirm password | required; must equal the password |

Every rule gets a `message`.

The last rule needs **another field's value**. Write it with `validate(p.confirmPassword, ({ value, valueOf }) => …)`.

### 1.3 — Show errors at the right time

- Show a field's errors only **after it has been touched**. Make a small component for that (`<uacs-field-errors [field]="form.name()">`), so every field shows its errors the same way.
- Link each error text to its input with `aria-describedby`.
- Submitting an empty form must show **every** problem at once.

### 1.4 — Ask the server

Is the username free? `GET /users?username=…` answers with a list.

- Use `validateHttp`. Only ask when the username's format is valid.
- Add `debounce(p.username, 300)`. What happens when you leave the field before the 300 ms are up?
- Show "Checking…" while `pending()` is true.

### 1.5 — Submit

- `form(model, schema, { submission: { action: async () => … } })` and `<form [formRoot]="form">`.
- Disable the button while `form().submitting()` is true.
- On success, show a welcome message and `reset()` the form.
- On failure, return an error from the action. Where does it appear?

**Do not send the password** to json-server: it would sit in plain text in a JSON file that anyone can `GET`. Map the form to the server's shape without it, as in Lecture 10.

### 1.6 — The same form, from an AI assistant *(in class)*

[`solution/src/app/legacy/registration-reactive.ts`](solution/src/app/legacy/registration-reactive.ts) is the same form written with **reactive forms**: `FormBuilder`, `Validators`, a group-level validator and an async validator built from `timer` and `switchMap`. This is what assistants most often produce.

1. Read it, and match each part to your Signal Forms version. Where does each rule live? How does the cross-field rule see the other field?
2. [`registration.behaviour.ts`](solution/src/app/registration/registration.behaviour.ts) holds eight tests that use only labels, typing and messages. Run them against **both** versions. Why can the same tests test two different implementations?
3. Translate the reactive version to Signal Forms yourself, without looking at the solution, and keep the eight tests green.

---

## Exercise 2 — An Edit Form

**Practises:** loading into a form, `linkedSignal`, `dirty`, saving with `PATCH`, the unsaved-changes guard, `beforeunload`.

1. A `/posts` page that lists the posts, newest first. Let the server sort: `?_sort=-publishedAt`. Each post links to `/posts/:id/edit`.
2. The edit page loads the post with `httpResource`, using `parse` from Lecture 10.
   - Its form edits a **copy**: `linkedSignal(() => …the loaded post…)`. Why not `signal(…)`?
   - Fields: title (5–120 characters), text (required, at most 2000), likes (a number, at least 0).
3. **Save** sends only what changes, `PATCH /posts/:id`, in the server's shape (likes as text). Disable Save while saving **and** while nothing has changed.
4. Lecture 09's `unsavedChangesGuard` works unchanged: `dirty()` is `form().dirty()`.
   - After saving, `reset()` the form **before** navigating back. What would the guard do otherwise?
5. Closing the tab skips the router. Add a `beforeunload` listener (in the `host` object) that warns only when there are unsaved changes.
6. A post that does not exist (`/posts/999/edit`) shows a message, not a broken form.

---

## Exercise 3 — Tests by AI

**Practises:** reading generated tests critically, testing behaviour rather than implementation, mutation testing by hand.

1. Write `post-stats.ts` with four pure functions:
   - `totalLikes`;
   - `averageLikes`: one decimal, 0 for no posts;
   - `mostLiked(posts, n)`: on a tie, the newer post first;
   - `postsPerMonth`: in UTC.
2. Ask your assistant: *"Write tests for post-stats.ts."* Save its answer as `post-stats.ai.spec.ts`, unchanged.
3. Read the tests. For each one, ask:
   - Where does the expected value come from?
   - Would this test fail if the code were wrong?
4. **Break the code on purpose**, one small bug at a time:
   - start the total at 1;
   - forget the empty-list check;
   - sort the wrong way;
   - forget the tie-break;
   - sort the caller's array in place;
   - count months from 0.

   Run the tests after each one, and write down which bugs survive.
5. Write `post-stats.spec.ts` that catches all six.

The solution automates step 4: `npm run mutate` applies each bug, runs both spec files, and restores the code. Its result: the AI-style tests catch **1 of 6** bugs; ours catch **6 of 6**. Ours caught only 5 at first. Find out why in the notes.

---

## Exercise 4 — Accessibility Audit

**Practises:** keyboard testing, labels, names, headings, announcing changes, contrast; `axe-core` and Lighthouse, and their limits.

1. Take one page of your app (or the solution's `signup-before`) and use it **with the keyboard only**: Tab, Shift+Tab, Enter, Space. Write down everything you cannot reach or cannot tell.
2. Run Lighthouse (DevTools → Lighthouse → Accessibility) on it, and read every item.
3. Add an automated check to your tests: `npm install -D axe-core`, then `await axe.run(fixture.nativeElement)` in a spec, and expect no violations.
4. Fix everything: from step 1, step 2 *and* step 3.
5. Compare: how many of your problems did the tools find on their own?

Hint: in the solution, axe finds **4** problems in `signup-before` in a real browser, and only **2** in the jsdom test (no contrast, no surrounding headings). `signup-after.html` lists the ten changes it needed.

---

## Exercise 5 — Deferred Loading

**Practises:** `@defer`, triggers, `@placeholder` / `@loading` / `@error`, lazy chunks, testing deferred blocks.

1. A page with a long introduction, and at the bottom a chart: an SVG bar chart of the 10 most liked posts, reusing `mostLiked` from exercise 3.
2. Wrap the chart in `@defer (on viewport)`, with a `@placeholder`, a `@loading (minimum 300ms)` and an `@error`.
3. `ng build`: find the chart's component under **Lazy chunk files**.
4. See it load:
   - run `ng serve --configuration production`, open DevTools → Network (filter: JS), and scroll down. The chunk arrives when the placeholder comes into view.
   - The development server adds hot-reload requests of its own, so the effect is clearer in a production build.
5. Test it with `deferBlockBehavior: DeferBlockBehavior.Manual` and `fixture.getDeferBlocks()`: placeholder first, then loading, then the chart.
6. Try other triggers: `on idle`, `on interaction`, `on hover`, `when someSignal()`. Which one fits which kind of content?

---

## Exercise 6 — Review an AI Feature *(homework)*

**Practises:** the review checklist from Class 22.

Ask your assistant for a small feature in your app, for example: *"Add a page that searches posts by title and highlights the match."* Do not fix anything yet. Write a review, `REVIEW.md`, that goes through the checklist:

- builds without warnings;
- modern APIs only;
- real types (no `any`);
- loading, error and empty states;
- accessible;
- tests that fail when the code is broken;
- you can explain every line.

For each problem, write:
- what is wrong;
- how you found it ("seen in the browser", "read in the code", "a test failed");
- what the fix is.

Then fix it, and add the tests the review asked for.

The solution has a feature like this in [`solution/src/app/ai-feature/`](solution/src/app/ai-feature), with its review in `REVIEW.md`. It has three bugs a user will hit, and all three were seen in the browser. Review your own feature first, then compare.

---

## Hints

<details>
<summary><strong>Exercise 1</strong></summary>

- Imports come from `@angular/forms/signals`: `form`, `FormField`, `FormRoot`, `schema`, `apply`, `required`, `email`, `minLength`, `pattern`, `validate`, `validateHttp`, `debounce`.
- A `schema(...)` is not called directly: inside `form(model, (p) => { … })`, use `apply(p, registrationSchema)`, then add more rules.
- `form.name` is the field; `form.name()` is its state: `value()`, `valid()`, `touched()`, `dirty()`, `errors()`, `pending()`.
- Signal Forms add **no** CSS classes. For `ng-invalid` / `ng-touched`, add `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })`, with `NG_STATUS_CLASSES` from `@angular/forms/signals/compat`.
- An error returned from the submission action without a `fieldTree` lands on the form itself: show `form().errors()` above the button.
- In component tests:
  - `fixture.whenStable()` waits for the open username check, so answer it first;
  - `whenStable()` does **not** wait for the code after `await` in the submit action, so wait a few milliseconds.

</details>

<details>
<summary><strong>Exercise 2</strong></summary>

- `linkedSignal` resets the copy when a new post arrives, and can be written to in between. A plain `signal` would never see the loaded post.
- `form().reset(this.model())` makes the current values the new "clean" state: not dirty, not touched.
- `host: { '(window:beforeunload)': 'onBeforeUnload($event)' }`, then `event.preventDefault()` when dirty. Browsers show their own generic text; yours is ignored.

</details>

<details>
<summary><strong>Exercise 3</strong></summary>

- An expected value computed **the same way as the code** agrees with every bug. Work it out by hand.
- `toBeDefined()`, `typeof … 'number'` and "length is at most n" pass for wrong answers. `NaN` is a number.
- Tests that share one array can hide a bug: if one test sorts it in place, the next starts from sorted data.
- Edge cases worth a test: an empty list, a tie, `n` larger than the list, the last minute of a month in UTC.

</details>

<details>
<summary><strong>Exercise 4</strong></summary>

- A placeholder is not a label: it disappears while you type. axe accepts it as a name anyway.
- `<div (click)>` cannot be reached with Tab. A `<button>` can, and works with Enter and Space for free.
- Decorative images: `alt=""`. Icon-only buttons: `aria-label`.
- Changes that appear without a page load (an error, "Subscribed!") need `role="status"` / `role="alert"` to be announced.
- jsdom cannot measure colour contrast; axe reports it as "incomplete". Lighthouse in the browser can.

</details>

<details>
<summary><strong>Exercise 5</strong></summary>

- A deferred component must not be referenced anywhere else outside `@defer`, or it is bundled normally.
- `await block.render(DeferBlockState.Complete)` moves the block on in a test.

</details>
