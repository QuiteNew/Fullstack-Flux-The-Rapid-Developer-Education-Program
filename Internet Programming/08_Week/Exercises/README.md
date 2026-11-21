# Internet Programming — Exercises #08

Detailed tasks for the six exercises in `Exercises08.pptx`.

These exercises practise Classes 15 and 16: templates, bindings, control flow, child components,
pipes — and signals. Keep the notes open: `Class15-ComponentsTemplates.md` and
`Class16-Signals.md` in `Lecture08/Materials`.

**Ground rules**

- **One Angular 22 project for all of them.** `ng new exercises08`, then one component per
  exercise, each on its own route (or simply shown one after the other in `app.html`).
- **State in signals, derived values in `computed()`.** If you find yourself calling `.set()` on
  one signal because another one changed, stop: that is a `computed()`.
- **Immutable updates.** `update(list => [...list, item])`, never `list().push(item)`.
- **Built-in control flow only:** `@if`, `@for`, `@switch` — no `*ngIf`, `*ngFor`, `ngClass`.
- **AI is allowed** — with the project's rules file. Read everything it writes, and check it
  against the review list in Class 15, slide 10.
- **Read the build warnings, not just the errors.** Some template mistakes are only warnings —
  and then the page silently shows the wrong thing.
- The solutions are in [`solution/`](solution/README.md). Try first.

---

## Exercise 1 — Counter

**Practises:** `signal`, `set`, `update`, `computed`, event binding.

1. A component with a count, starting at 0, and three buttons: **−1**, **+1** and **Reset**.
2. A **computed** message under the number: `Even` or `Odd`.
3. The count never goes below 0. Disable the **−1** button at 0 — with a computed `atMinimum`,
   bound to `[disabled]`. Disable **Reset** when the count is already 0.

Then break it on purpose: write `{{ count }}` instead of `{{ count() }}`. Does it build? What
does the page show? What does the build output say?

---

## Exercise 2 — Todo List

**Practises:** signals holding arrays, immutable updates, `@for` with `track` and `@empty`,
forms without a forms library, `effect()`.

1. A `Todo` has an `id`, a `text` and `done`. Keep the list in **one** signal.
2. An input and an **Add** button inside a `<form>`. Read the input through a template reference
   variable (`#text`), and stop the form from reloading the page. Ignore empty or blank text.
3. Each todo: a checkbox that toggles `done` (done todos are crossed out with `[class.done]`),
   and a **✕** button that removes it.
4. Every change is an **immutable update**: add with spread, toggle with `map`, remove with
   `filter`.
5. The title says `Todo list (2 of 5 left)` — a `computed`.
6. An empty list shows "Nothing to do." — `@empty`.
7. **Save to `localStorage`** whenever the list changes, with `effect()`, and load it when the
   component starts.

Questions: why must the ✕ button have an `aria-label`? Where would `Date.now()` go wrong as an id?

---

## Exercise 3 — Parent and Child

**Practises:** `input()`, `output()`, `model()`, two-way binding, composition.

Create a reusable `StarRating` component:

- `max` — an **input**, default 5: how many stars to show
- `value` — a **model**, the current rating; clicking a star sets it
- `cleared` — an **output**, emitted by a **Clear** button
- each star is a `<button>` with an `aria-label` like `4 of 5`; filled stars get a class

Then a parent that uses it twice — one with 5 stars, one with 10 — binds each to its own signal
with `[(value)]`, shows an average as a `computed`, and logs which rating was cleared.

Which of these is right, and why does the other one not build?

```html
<uacs-star-rating [(value)]="lectures" />
<uacs-star-rating [(value)]="lectures()" />
```

---

## Exercise 4 — Filter and Sort

**Practises:** `computed` over several signals, template reference variables, `@let`,
`linkedSignal`.

This is Lecture 06's demo 5 — the sortable, filterable table you saw built by hand — in Angular.

1. A list of authors (name, nationality, birth year, alive, number of books), as a constant in
   the component.
2. Filters: a name text box, a nationality `<select>` (filled from the data), an "alive only"
   checkbox. Each one sets a signal. Read the inputs with template references (`#name`) — not
   with `$any($event.target)`.
3. Clickable column headers: click once to sort ascending, again for descending, with an arrow
   on the sorted column. One signal holds `{ key, ascending }`.
4. **One** `computed` — `visible` — filters and sorts. Use the comparator factory from
   Lecture 06 (`by(key, ascending)`).
5. "Showing 2 of 6", and a message when nothing matches.
6. Click a row to select it. The selection is a **`linkedSignal`** that follows `visible`: if the
   selected author disappears because of a filter, the first visible one becomes selected.

---

## Exercise 5 — A Custom Pipe

**Practises:** `@Pipe`, `PipeTransform`, pure functions, testing.

1. Write the logic as **plain functions** first, in their own file:
   - `plural(count, singular, pluralForm?)` → `"1 Novel"`, `"3 Novels"`, `"2 children"`
   - `summarize(counts)` → `{ Novel: 3, Novella: 2, Collection: 1 }` becomes
     `"3 Novels, 2 Novellas and 1 Collection"`
2. Two pipes that call them: `{{ 3 | plural: 'Novel' }}` and `{{ counts | summary }}`.
3. Test the functions with Vitest (`ng test`): one book, several kinds, none, zero counts.
4. What does `summarize({ 'Non-Fiction': 3 })` give? Is that English? Fix it.

Pipes are **pure**: Angular calls `transform` again only when the input is a different value.
What happens if you change the `counts` object in place?

---

## Exercise 6 — The Midterm, in Angular *(homework)*

Rebuild the 2025 dry-run midterm —
[the specification](https://github.com/sweko/uacs-internet-programming-exams/blob/main/dry-run-mid-term-2025/docs/authors.md)
— as an Angular application, with everything you learned this week.

- **The data:** copy
  [`authors.json`](https://github.com/sweko/uacs-internet-programming-exams/blob/main/dry-run-mid-term-2025/data/authors.json)
  into your project and import it (`import data from './authors.json'`). Loading it over HTTP
  comes in Lecture 10.
- **The rules as pure functions,** in a file with no Angular in it: the age, the books summary,
  the years active. Test them.
- **The component:** signals for the filters and the sort, `computed` for the rows.

**Look at the data before you write any code.** It is deliberately messy — like real data.
Find every inconsistency first, and decide how to handle each one.

---

## Hints

<details>
<summary><strong>Exercise 1</strong></summary>

- `protected readonly parity = computed(() => (this.count() % 2 === 0 ? 'Even' : 'Odd'));`
- `{{ count }}` builds — with **warnings** NG8109 and NG8117 — and the page shows
  `[Signal (count): 0]`. Only a warning: read them.

</details>

<details>
<summary><strong>Exercise 2</strong></summary>

- `<form (submit)="$event.preventDefault(); add(text)">` and `<input #text />` — `text` is the
  `HTMLInputElement` itself, typed.
- Toggle: `list.map(t => t.id === id ? { ...t, done: !t.done } : t)` — a new object for the one
  that changed, the others reused.
- `effect(() => localStorage.setItem(KEY, JSON.stringify(this.todos())))` in the constructor.
  That is a side effect — exactly what `effect` is for. Deriving state is not.
- A ✕ alone means nothing to a screen reader: `[attr.aria-label]="'Remove ' + todo.text"`.
- Two todos added in the same millisecond would get the same `Date.now()` id, and `track`
  could no longer tell them apart. The highest id + 1 is safe.

</details>

<details>
<summary><strong>Exercise 3</strong></summary>

- `readonly max = input(5); readonly value = model(0); readonly cleared = output<void>();`
- Inside the child, `this.value.set(star)` writes straight back into the parent's signal.
- `[(value)]="lectures"` passes the **signal**, which two-way binding can write to.
  `[(value)]="lectures()"` passes a number — "Unsupported expression in a two-way binding".

</details>

<details>
<summary><strong>Exercise 4</strong></summary>

- `<input #name (input)="nameFilter.set(name.value)" />`
- `filter()` already returns a new array, so `.sort()` after it is safe.
  **`toSorted()` does not compile** in a new Angular 22 project: the project targets ES2022, and
  `toSorted` is ES2023 (TS2550).
- `linkedSignal({ source: this.visible, computation: (rows, previous) => rows.some(a => a.name === previous?.value) ? previous?.value : rows[0]?.name })`

</details>

<details>
<summary><strong>Exercise 5</strong></summary>

- `@Pipe({ name: 'plural' }) export class PluralPipe implements PipeTransform { transform(count: number, singular: string, pluralForm?: string) { return plural(count, singular, pluralForm); } }`
- `summarize({ 'Non-Fiction': 3 })` with a plain "add an s" rule gives `3 Non-Fictions`. Keep a
  small table of exceptions: `3 Non-Fiction books`.
- Changing `counts` in place: same object, so a pure pipe does not run again — the page keeps
  showing the old text.

</details>

<details>
<summary><strong>Exercise 6</strong></summary>

What is messy in `authors.json`:

- it is `{ "authors": [...] }`, not an array
- ids are sometimes strings (`"1"`), sometimes numbers (`2`)
- book years are sometimes strings (`"2015"`)
- book types: `Novel`, `novel`, `NOVEL` — normalize them against the five allowed types
- dates in six shapes: `1972-08-06`, `1920-1-2`, `1890.08.20`, `1929/10/21`, `08/22/1920`,
  `11-05-2001`. `08/22/1920` can only be month first; `11-05-2001` could be either — decide, and
  write the decision down in a comment
- avoid `new Date("1970-06-20")` for the age: it is midnight **UTC**, which is the previous day
  west of Greenwich. Split the string instead.

The solution: `solution/src/app/midterm/author.ts` (the rules, with tests in `author.spec.ts`)
and `midterm.ts` (the component).

</details>
