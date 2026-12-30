# Review: "search posts by title" (exercise 6)

The code under review is `post-search.ts`, `post-search.html` and `post-search.spec.ts`. The prompt was "Add a page that searches posts by title and highlights the match".

The verdict is **not mergeable**. It compiles, and in a quick try it seems to work. But it has three real bugs that a user will hit, and almost every point of the checklist fails.

Each problem below marked **(seen)** was checked in the browser against json-server.

## The checklist (Class 22, slide 8)

| Check | Result |
|---|---|
| Builds without warnings | ✔ It does, and that proves little: the old `*ngIf` / `*ngFor` compile without a single warning |
| Modern APIs only | ✘ See "Old APIs" below |
| Real types, no `any` | ✘ `any` appears five times, and the server's data is used raw |
| Loading, error and empty states | ✘ Loading never ends, there is no error state and no empty state |
| Accessible | ✘ The input has no label, and the results are not announced |
| Tests that fail when the code is broken | ✘ The one test passes even if `search()` does nothing |
| You can explain every line | ✘ For example: why `keyup`? Why a `RegExp` built from what the user typed? |

## Bugs a user will hit

1. **The results are always one keystroke late, and "Loading..." never goes away. (seen)**
   - What happens: type `q`, and nothing appears. Type `u`, and the results for `q` appear, still under "Loading...".
   - Why: `results` and `loading` are plain fields, changed inside `subscribe`. The app is zoneless and the component is OnPush (both are Angular 22 defaults), so nothing tells Angular the view is out of date. The page updates only on the next keyup, which is the same bug as Lecture 07's "Loading…" demo.
   - Fix: keep the state in signals, or better, don't subscribe by hand at all (see the end of this review).
2. **Typing `(` breaks the page. (seen)**
   - What happens: the console shows `SyntaxError: Invalid regular expression: /qu(/gi: Unterminated group`, and the list goes blank.
   - Why: `highlight()` builds a `RegExp` from whatever the user typed, and `( [ * + ? \` all mean something in a regular expression.
   - Fix: escape the term, or split the title with `indexOf` and no `RegExp`.
3. **"Most liked first" is not. (seen)**
   - What happens: the likes come out as 93, 9, 7, 64, 6, 58, 5, 45…
   - Why: the server stores likes as **text**, and `a.likes < b.likes` compares text character by character.
   - Fix: map the server's data to a client model where `likes` is a number (Lecture 10, "Server shape, client shape").

## Problems that will show up later

4. **A request for every key, with no cancelling.**
   - Typing `computer` sends 8 requests.
   - Nothing cancels the old ones. With a slow network, an older answer can arrive last and overwrite the newest, as in Lecture 10's search lab.
   - The fix is `debounceTime` + `switchMap`, or `debounced()` + `httpResource`.
5. **The query string is glued together.** `'...?title:contains=' + this.term` does not encode anything, so an `&` in the search splits the query. Use `{ params: { 'title:contains': term } }`, as in Lecture 05's `URLSearchParams`.
6. **`keyup` is the wrong event.** Pasting with the mouse, dictation and autofill produce no keyup. `(input)` catches every change.
7. **No error state.** If the server is down, the request fails, nothing handles it, and "Loading..." stays forever.
8. **No empty state.** A search with no matches shows nothing at all, which looks the same as "still loading" or "broken".
9. **HTML from strings.**
   - `[innerHTML]` with markup built by concatenation. Angular sanitizes `innerHTML`, so a `<script>` would not run here. Still, building HTML out of user input is how XSS bugs are born.
   - Highlighting can be done in the template, by splitting the title into the parts before, inside and after the match.
10. **A hard-coded URL.** `http://localhost:3000` is written into the component instead of the shared `API` constant.

## Old APIs (the "modern APIs only" check)

- `standalone: true`: it has been the default since Angular 19, so it is noise.
- `CommonModule` + `*ngIf` / `*ngFor` instead of `@if` / `@for`. `@for` also requires `track`, and `*ngFor` here has no trackBy.
- Constructor injection (`constructor(private http: HttpClient)`) instead of `inject()`.
- Plain mutable fields instead of signals. This is the cause of bug 1.
- A manual `subscribe` in a component (Lecture 10: "avoid subscribe() inside components").

## Types

- `results: any[]`, `event: any`, `data: any`, and `(a: any, b: any)` in the sort.
- With real types (`Post`, with `likes: number`), the compiler would have pointed at bug 3.
- `event.target.value` without a check. With `(input)="term.set($any($event.target).value)"`, or a Signal Forms field, there is no event object to type at all.

## Accessibility

- The only "label" is a placeholder. It disappears as soon as you type, and it is not a reliable name. Add a `<label>`.
- "Loading..." and the results change silently. A screen reader user is not told anything happened. Put the status in an element with `role="status"` (or `aria-live="polite"`).
- The `<mark>` highlight is fine.

## The test

`post-search.spec.ts` checks only that the component can be created. It would pass if `search()` were empty, if the sort were reversed, or if `(` crashed the page. Tests worth having:
- typing sends one request after a pause (`HttpTestingController`);
- the results appear in likes order, as numbers;
- a search containing `(` shows results and does not throw;
- an error shows a message;
- no matches shows "No posts found".

## What a good version looks like

Lecture 10 already has the pieces:
- its signals search box (`search-signals.ts`): a signal for the query, `debounced()`, and an `httpResource` with `@if` branches for every state;
- its posts page's `parse: parsePosts`, which gives `Post`s with numeric likes.

Put the two together, with a `<label>` and a `role="status"`. The result is about as long as this feature, and it has none of the bugs above.
