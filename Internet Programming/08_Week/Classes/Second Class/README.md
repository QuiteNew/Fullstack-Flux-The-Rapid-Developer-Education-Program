# Class 16 — Signals

Companion notes for `Class16-Signals.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

[Class 15](Class15-ComponentsTemplates.md) was about what a component looks like: templates,
bindings, inputs and outputs. This class is about **state**: the values a component keeps,
the values it derives from them, and how Angular finds out that something changed. Nothing
here is a new idea. It is Lecture 06's *state → pure functions → render*, Lecture 06's
immutable updates and memoization, and Lecture 05's event loop — with Angular doing the
bookkeeping.

Every signal example that prints something was run with **`@angular/core` 22.2.5** in Node
(signals work outside components; only `effect` needs a component or service around it), and
the output shown is the real output. The component code is quoted from this lecture's
solution app in [`../Exercises/solution`](../Exercises/solution), which builds with Angular
22.2.5 and passes its tests. If you want to test yourself first, the quiz
**"What's the value?"** in [`Quiz/index.html`](Quiz/index.html) has twelve of these snippets;
every answer there was checked against real Angular too.

**Contents**

1. [State, again](#1-state-again-slide-3)
2. [signal()](#2-signal-slide-4)
3. [computed()](#3-computed-slide-5)
4. [linkedSignal()](#4-linkedsignal-slide-6)
5. [effect()](#5-effect-slide-7)
6. [Signals in templates](#6-signals-in-templates-slide-8)
7. [Change detection in 2026](#7-change-detection-in-2026-slide-9)
8. [Common mistakes](#8-common-mistakes-slide-10)
9. [Vocabulary](#9-vocabulary)

---

## 1. State, again (slide 3)

### Your own code, from last week

In Lecture 07's class, Group 2 wrote a `Hello` component that switches between two names
(`Lecture07/Exercises/Group2/exercise-one/src/app/hello/hello.ts`):

```ts
export class Hello {
  names = ["Wekoslav", "Weko"];
  index = signal(0);
  name = signal(this.names[this.index()]);

  changeName() {
    this.index.update(old => 1 - old);
    this.name.set(this.names[this.index()]);
  }
}
```

It works. Click the button, the name changes. But look at what the code is really saying:
there are **two** pieces of state, `index` and `name`, and `changeName` has to remember to
update both of them, in the right order. `name` is not really state at all — it is always
`names[index]`. It is a **derived value** that the code keeps in sync by hand.

What happens if someone later adds a second method, `reset()`, that does
`this.index.set(0)` and forgets the second line? The quiz has this exact case:

```ts
const names = ["Wekoslav", "Weko"];
const index = signal(0);
const name = signal(names[index()]);
index.set(1);
console.log(name());
```

```text
Wekoslav
```

`signal(names[index()])` reads `index` **once**, when the signal is created. The result is
just a starting value; the new signal has no idea where it came from. The fix is one word:

```ts
const name = computed(() => names[index()]);
index.set(1);
console.log(name());
```

```text
Weko
```

Now `name` is a *function of* `index`, and Angular keeps it up to date. `changeName` shrinks
to one line, and there is no second line to forget. By the end of this class you should be
able to look at any piece of state and ask: **is this something the user (or the server)
changes, or is it something I can calculate from other state?** The first kind is a
`signal`. The second kind is a `computed`.

### Lecture 06 said the same thing

In [Class 12, section 9](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#9-putting-it-together)
and the demo [`05-state-and-render.html`](../../Lecture06/Materials/Demos/05-state-and-render.html)
you built a filterable, sortable authors table by hand:

1. **state** — one object with the data, the filters and the sort order;
2. **pure functions** — `visibleRows(state)` turns the state into the rows to show;
3. **render** — rebuilds the table from those rows;
4. every event handler changes the state and calls `render()` again.

The rule was: only the state is stored; everything else is calculated from it. Group 2's
`name` breaks that rule: it stores something that could be calculated.

### Angular does the rendering — but it needs to know when

In Angular, step 3 disappears from your code: the template *is* the render function, and
Angular runs it for you. That leaves one question. In the demo, you called `render()`
yourself, so you always knew when the page was updated. Angular has to find out **when the
state changed** on its own.

That is what signals are for. A signal is a value that **tells Angular when it changes**.
When a template reads `count()`, Angular remembers "this template depends on `count`". When
`count` is set to a new value, Angular knows exactly which templates need to update — and
which do not.

| Lecture 06 demo | Angular with signals |
|---|---|
| `const state = { filter: '', sort: … }` | `filter = signal('')`, `sort = signal(…)` |
| `state.filter = value; render();` | `this.filter.set(value)` — no `render()` |
| `visibleRows(state)` | `visible = computed(() => …)` |
| the memo cache you wrote by hand | built into `computed` |
| `render()` | the template, run by Angular |
| saving to `localStorage` after a change | `effect(() => …)` |

---

## 2. signal() (slide 4)

### A value that notifies when it changes

```ts
import { signal } from '@angular/core';

const count = signal(0);      // create, with a starting value
console.log(count());         // read: call it like a function
count.set(5);                 // write: replace the value
count.update((n) => n * 2);   // write: compute the new value from the old one
console.log(count());
```

```text
0
10
```

That is the whole API of a writable signal: **call it to read**, **`set`** to replace,
**`update`** to compute the new value from the old one. A signal is a function — `typeof
count` is `"function"` and `typeof count()` is `"number"` — which is why forgetting the
parentheses is the most common signal bug (section 8).

TypeScript infers the type from the starting value. When the starting value does not tell
the whole story, give the type explicitly:

```ts
const selected = signal<string | undefined>(undefined);
const todos = signal<Todo[]>([]);
```

### set or update?

Use **`set`** when the new value does not depend on the old one (a text box's content, a
reset to zero, data that just arrived). Use **`update`** when it does (add one, toggle,
append to a list). `update(fn)` is exactly `set(fn(current))`; it is there because the
second form is easy to get wrong.

Group 1's `Hello` from Lecture 07 used both: `this.name.update(…)` builds the new name from
the old one (appending " - changed"); `this.time.set(new Date().toLocaleTimeString())` does
not. Both `name` and `time` really are state — something outside the code (a click, the
clock) changes them. Compare that with Group 2's `name`.

### What counts as "changed"

A signal compares the old and the new value with **`Object.is`** — for primitives, that is
`===`. Setting the same value again is not a change, and nothing that depends on the signal
runs again. From the quiz:

```ts
const price = signal(10);
let runs = 0;
const withTax = computed(() => { runs++; return price() * 1.18; });
withTax();
price.set(10);    // same value — not a change
withTax();
price.set(20);    // a change
withTax();
console.log(runs);
```

```text
2
```

For objects and arrays, `Object.is` compares **references**, not contents. Two different
arrays with the same elements are "different"; the same array, after you `push` into it, is
"the same". That is the reason for the next rule.

### Update immutably

You met this in [Class 12, section 6](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda):
to change a list or an object, create a **new** one. With signals it is not a matter of
style any more — it is the only way the signal can notice:

```ts
const list = signal([1, 2]);
const size = computed(() => list().length);
console.log(size());
list().push(3);         // changes the array inside the signal...
list.set(list());       // ...and sets the same array back
console.log(list().length, size());
```

```text
2
3 2
```

The array now has three elements, but the signal holds the same reference it held before,
so as far as Angular is concerned nothing happened. `size` still says 2, and a template
showing the list would not update. The immutable version:

```ts
list.update((old) => [...old, 3]);
console.log(list().length, size());
```

```text
3 3
```

The patterns are the ones from Lecture 06: spread to add, `map` to change one item, `filter`
to remove. The todo list in the solution app uses all three
(`solution/src/app/todos/todo-list.ts`):

```ts
protected readonly todos = signal<Todo[]>(loadTodos());

protected add(input: HTMLInputElement): void {
  const text = input.value.trim();
  if (!text) return;
  this.todos.update((list) => [...list, { id: Math.max(0, ...list.map((t) => t.id)) + 1, text, done: false }]);
  input.value = '';
}

protected toggle(id: number): void {
  // A new array with a new object for the changed todo; the others are reused.
  this.todos.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
}

protected remove(id: number): void {
  this.todos.update((list) => list.filter((t) => t.id !== id));
}
```

A side note on `add`: the new id is the highest existing id plus one. `Date.now()` looks
like an easy unique id, but two todos added in the same millisecond (a test, or a script
that adds several at once) would get the same id — and `@for (… ; track todo.id)` needs ids
to be unique.

### Read-only views: asReadonly()

Sometimes one piece of code should be able to change a signal and everybody else should only
read it. `asReadonly()` returns a view of the same signal without `set` and `update`:

```ts
const count = signal(0);
const readOnly = count.asReadonly();
console.log(typeof readOnly.set);
count.set(5);
console.log(readOnly());
```

```text
undefined
5
```

The read-only view always shows the current value; it just cannot change it. You will use
this in Lecture 09, where a **service** keeps a private writable signal and exposes only the
read-only one, so that every change goes through the service's own methods:

---

## 3. computed() (slide 5)

### Derived from other signals

A `computed` is a signal whose value is calculated from other signals. You give it a
function; it calls the function, and **automatically tracks every signal the function
reads**. When any of them changes, the computed is out of date and will recalculate the next
time someone reads it.

The counter from the solution app (`solution/src/app/counter/counter.ts`):

```ts
export class Counter {
  protected readonly count = signal(0);

  // Derived state: never stored, never set by hand — recalculated when count changes.
  protected readonly parity = computed(() => (this.count() % 2 === 0 ? 'Even' : 'Odd'));
  protected readonly atMinimum = computed(() => this.count() <= 0);

  protected increment(): void {
    this.count.update((n) => n + 1);
  }
  // decrement(), reset() …
}
```

```html
<p class="count">{{ count() }}</p>
<p>{{ parity() }}</p>
<button type="button" (click)="decrement()" [disabled]="atMinimum()">−1</button>
```

There is no line anywhere that says "and now update `parity`". The increment, decrement and
reset methods only touch `count`. That is the whole point.

A computed is **read-only**: it has no `set` and no `update`. If you find yourself wanting to
set a computed, either it is really state (make it a `signal`), or you want a value that
*starts* from other state but can be changed — that is `linkedSignal` (section 4).

### Lazy and memoized

In [Class 12, section 7](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#memoization--you-wrote-a-cache)
you wrote a memoization cache: remember the result for given inputs, recalculate only when
the inputs change. `computed` is that cache, built in, and it knows its inputs without you
listing them.

```ts
const price = signal(10);
let runs = 0;
const withTax = computed(() => { runs++; return price() * 1.18; });
console.log(runs);
withTax(); withTax(); withTax();
console.log(runs);
```

```text
0
1
```

Two properties are visible here:

- **Lazy.** Creating a computed runs nothing. The function runs the first time someone reads
  the value.
- **Memoized.** Three reads, one run. The function runs again only after one of its
  dependencies has changed — and then only when someone reads it again.

This is why it is fine to call `visible()` five times in a template, and why the computed
function must be **pure** ([Class 12, section 5](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#5-pure-functions-slide-7)):
you do not control when, or how often, it runs. No `console.log` you rely on, no HTTP calls,
no setting other signals.

### Reading without depending: untracked

A computed depends on the signals it **actually read** the last time it ran. To read a signal
**without** making it a dependency, wrap the read in `untracked`:

```ts
const a = signal(1);
const b = signal(10);
const total = computed(() => a() + untracked(b));
console.log(total());
b.set(20);
console.log(total());
a.set(2);
console.log(total());
```

```text
11
11
22
```

Changing `b` alone does not recompute `total`; changing `a` does, and then it reads the
current `b`.

### Filtering, sorting, totals — the midterm, in Angular

The authors table in the solution app (`solution/src/app/authors/authors.ts`) is the Lecture
06 demo rewritten with signals. The state is three filters and a sort order:

```ts
protected readonly all = signal(AUTHORS);

protected readonly nameFilter = signal('');
protected readonly nationality = signal('');
protected readonly aliveOnly = signal(false);
protected readonly sort = signal<{ key: SortKey; ascending: boolean }>({ key: 'name', ascending: true });
```

and the rows to show are one computed:

```ts
protected readonly visible = computed(() => {
  const text = this.nameFilter().trim().toLowerCase();
  const country = this.nationality();
  const { key, ascending } = this.sort();
  return this.all()
    .filter((a) => a.name.toLowerCase().includes(text))
    .filter((a) => country === '' || a.nationality === country)
    .filter((a) => !this.aliveOnly() || a.alive)
    .sort(by(key, ascending));   // safe: filter() already made a new array
});
```

`by(key, ascending)` is the comparator factory from Lecture 06, exercise 6. The event
bindings only change state — `(input)="nameFilter.set(name.value)"`,
`(click)="sortBy(column.key)"` — and the template reads `visible()`. Compared with the demo,
the state and the pure functions are the same; `render()` and every call to it are gone.

`.sort(…)` changes the array it is called on. Here that is safe, because `filter` already
returned a new array; without a `filter` in front you would be sorting the signal's own array
— mutating state inside a computed. Copy first: `[...names()].sort()`. (`toSorted()` would be
neater, but it is ES2023, and a new Angular 22 project compiles for ES2022, so it does not
compile.)

The homework version (`solution/src/app/midterm/midterm.ts`) is the 2025 dry-run midterm,
and it shows one more idea: **split the work by what it depends on.** Age, years active and
book counts depend only on the data, so they are computed once:

```ts
// Everything derived from each author, computed once per author — not on every sort or filter.
protected readonly rows = computed<Row[]>(() =>
  this.authors().map((author) => {
    const active = yearsActive(author, this.today);
    return {
      author,
      alive: isAlive(author),
      age: age(author, this.today),
      counts: countByType(author),
      active: active ? `${active.start} - ${active.end}` : '',
      activeStart: active?.start ?? 0,
    };
  }),
);
```

and `visible` filters and sorts `this.rows()`. Typing in the name box recalculates
`visible`, but not `rows` — `rows` does not read `nameFilter`. In the Lecture 06 version
you had to think about this; here it falls out of the dependency graph.

Totals and averages are the same pattern. From the rating demo
(`solution/src/app/rating/rating-demo.ts`):

```ts
protected readonly average = computed(() => {
  const scores = [this.lectures() / 5, this.exercises() / 10].filter((s) => s > 0);
  return scores.length ? `${Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100)}%` : '—';
});
```

---

## 4. linkedSignal() (slide 6)

### Writable, but reset when its source changes

Some values are *almost* derived. A typical one: "the selected item in a list". It starts as
the first item. The user can click another one — so it must be writable, and `computed` is
out. But when the list changes, the old selection may not even be in it any more, so it must
follow the list — and a plain `signal` will not do that.

`linkedSignal` is exactly that: a signal you **can** `set`, which **resets** whenever its
source changes.

```ts
const options = signal(["small", "medium", "large"]);
const chosen = linkedSignal(() => options()[0]);
chosen.set("large");
console.log(chosen());
options.set(["S", "M"]);
console.log(chosen());
```

```text
large
S
```

The short form, `linkedSignal(() => …)`, looks like a computed: the function is the source
and the reset value at once. The user's choice wins until `options` changes; then the
function runs again and its result replaces the choice.

### Keeping the old value when it still makes sense

Resetting to the first item every time is often too eager. If the user selected "Chiang" and
then typed a filter that still shows Chiang, the selection should stay. The long form gives
you the previous value:

```ts
const rows = signal(['Ishiguro', 'Le Guin', 'Chiang']);
const selected = linkedSignal({
  source: rows,
  computation: (list, previous) => list.includes(previous?.value) ? previous.value : list[0],
});
console.log(selected());
selected.set('Chiang');
rows.set(['Chiang', 'Lem']);       // Chiang is still there — keep it
console.log(selected());
rows.set(['Lem', 'Tokarczuk']);    // Chiang is gone — first row
console.log(selected());
```

```text
Ishiguro
Chiang
Lem
```

- `source` is the signal to follow.
- `computation(newSource, previous)` decides the value whenever the source changes.
  `previous` is `undefined` the first time; after that it has `.source` (the old source
  value) and `.value` (the old value of the linked signal, including anything the user set).

The authors table uses exactly this, with the `visible` computed as the source
(`solution/src/app/authors/authors.ts`):

```ts
// linkedSignal: the user can change the selection — but whenever the visible rows change,
// it resets to the first row (or keeps the current one if it is still visible).
protected readonly selected = linkedSignal<Author[], string | undefined>({
  source: this.visible,
  computation: (rows, previous) =>
    rows.some((a) => a.name === previous?.value) ? previous?.value : rows[0]?.name,
});
```

The two type parameters are the source type (`Author[]`) and the value type (`string |
undefined` — the list can be empty). Each row's `(click)="selected.set(author.name)"` is
the user's half of the deal.

---

## 5. effect() (slide 7)

### For side effects

`signal` holds state, `computed` derives from it. Sometimes a change in state has to do
something **outside** the world of signals: write to `localStorage`, log, call a browser API
that is not part of the template (a chart library, the document title, focus). That is a
**side effect**, and `effect` is the place for it.

From the todo list (`solution/src/app/todos/todo-list.ts`):

```ts
constructor() {
  // A side effect, not derived state: save to localStorage whenever the list changes.
  effect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.todos()));
  });
}
```

The effect reads `todos()`, so it depends on `todos`. It runs once at the start, and again
every time the list changes. `add`, `toggle` and `remove` do not know that saving exists;
there is no "and don't forget to save" line in any of them — the same idea as `computed`,
applied to things that are not values. Loading is the other half, and it is plain code: the
signal's starting value is `loadTodos()`, which reads `localStorage` once.

### When it runs

An effect does not run in the middle of your code, the moment you call `set`. Angular
**schedules** it and runs it a little later, as part of its update cycle — after the current
event handler has finished, much like the tasks and microtasks of
[Class 09, section 4](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#4-the-javascript-event-loop-slide-6).
So if a click handler changes `todos` three times, the effect runs once, with the final list.
Do not write code that expects the effect to have run on the next line.

### Not for copying one signal into another

The most common misuse of `effect` looks like this:

```ts
// Wrong: an effect that keeps one signal in sync with another
readonly fullName = signal('');
constructor() {
  effect(() => {
    this.fullName.set(`${this.first()} ${this.last()}`);
  });
}
```

It is Group 2's `name` again, with the syncing moved from the click handler into an effect.
It works, mostly — but `fullName` is out of date between the change and the moment the effect
runs, it can be `set` by anyone to something unrelated, and it costs an extra update cycle.
The rule:

- **a value that is calculated from other signals** → `computed`;
- **a value calculated from other signals, that the user can also change** → `linkedSignal`;
- **something that must happen outside the signals** → `effect`.

```ts
readonly fullName = computed(() => `${this.first()} ${this.last()}`);
```

If you are calling `.set()` inside an effect, stop and check whether this should be a
`computed` or a `linkedSignal`.

### Runs in an injection context

`computed` and `signal` work anywhere — the examples in these notes run in plain Node.
`effect` does not: it belongs to a component or a service, and it is destroyed with it. So
it must be created in an **injection context**: a field initializer or the constructor, like
`inject()` ([Class 13, section 8](../../Lecture07/Materials/Class13-ModernAngular.md#8-component-lifecycle-slide-10)).

```ts
export class TodoList {
  private readonly save = effect(() => …);   // fine: field initializer
  constructor() { effect(() => …); }         // fine: constructor
  protected add() { effect(() => …); }       // error: not in an injection context
}
```

Called from a method, it fails at runtime with
`NG0203: effect() can only be used within an injection context such as a constructor, …`.
Create the effect once, up front; it will run whenever it needs to. (Its function also
receives an `onCleanup` callback, for undoing whatever the previous run started — a timer,
a listener.)

---

## 6. Signals in templates (slide 8)

### Call them

In a template, a signal is read the same way as in TypeScript — by calling it:

```html
<p>{{ count() }}</p>
<p>{{ parity() }}</p>
<button [disabled]="atMinimum()">−1</button>
@for (author of visible(); track author.name) { … }
```

Forget the parentheses and you are showing the function itself. `{{ count }}` still builds,
with a warning (NG8109), and the page shows:

```text
[Signal (count): 0]
```

Read the build warnings; this one is always a bug.

Calling `visible()` several times in one template is fine — it is memoized. If you want a
short name for it, a `@let` template variable reads it once:

```html
@let rows = visible();
@for (author of rows; track author.name) { … }
<p>Showing {{ rows.length }} of {{ all().length }}</p>
```

### Inputs, models and queries are signals too

Everything a component receives in modern Angular arrives as a signal, so it can be read in
a `computed` like any other. From the star rating component
(`solution/src/app/rating/star-rating.ts`):

```ts
readonly max = input(5);                 // input: set by the parent, read-only here
readonly label = input('Rating');
readonly value = model(0);               // model: the parent binds it with [(value)]
readonly cleared = output<void>();       // output: an event for the parent

protected readonly stars = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));
```

- **`input()`** is a read-only signal set by the parent. When the parent passes a different
  `[max]`, `stars` recalculates.
- **`model()`** is a *writable* signal shared with the parent: the child can `set` it, and
  the parent's `[(value)]="lectures"` signal changes with it.
- **Queries** — `viewChild()`, `viewChildren()`, `contentChild()` — give you elements or
  child components as signals too, which are `undefined` until the view exists.
- **`output()`** is the exception: an event, not a value, so it is not a signal.

This is why you should **not** read an input in the constructor (it has no value yet), and
why you rarely need `ngOnChanges` any more: whatever depends on an input is a `computed`.

### The template re-renders when a signal it reads changes

A template is, in effect, one big `computed`: Angular tracks which signals it read the last
time it ran. When one of them changes, that component is marked for update. When something
it did **not** read changes, the component is not even looked at. That is the "fine-grained"
part of fine-grained reactivity, and it is why signal-based Angular is fast without any
effort from you.

---

## 7. Change detection in 2026 (slide 9)

**Change detection** is how Angular decides which parts of the page to update. You saw the
short version in [Class 13, section 4](../../Lecture07/Materials/Class13-ModernAngular.md#4-angular-in-2026-slide-6);
here is why it matters for the code you write.

### From zone.js to zoneless

For most of Angular's history the answer was **zone.js**, a library that patched every
asynchronous browser API. After *any* callback, Angular re-checked *every* component, so
`this.authors = …` in an HTTP callback just worked — slowly, and by magic. Now:

- **Zoneless** is the default for new projects since **Angular 21** — no zone.js in
  `package.json`. Nobody is watching your `setTimeout` or your HTTP callback any more.
- **OnPush** is the default for components since **Angular 22**: a component is re-checked
  only when something tells Angular it needs to be.
### What triggers an update

In a zoneless, OnPush application, a component's template is updated when:

1. **a signal read by the template changes** — including inputs and models, which are
   signals;
2. **an event handler in the template runs** — `(click)`, `(input)`, … — because Angular
   wrapped that handler itself, it knows something may have changed;
3. **the `async` pipe receives a value** — the pipe tells Angular itself (you will meet it
   when you meet RxJS).

There is also a manual one, `ChangeDetectorRef.markForCheck()`, which is how libraries and
old code tell Angular "please look at me". In new code you should not need it.

Notice what is **not** on the list: a `setTimeout` callback, a `fetch().then(…)`, a
`subscribe(…)` callback, or a `setInterval` that assigns to a plain field. Those run
outside Angular's knowledge.

### The "Loading…" bug from Lecture 07

That is exactly what happened in
[Exercise 4 of Lecture 07](../../Lecture07/Exercises/Exercises07-Tasks.md#exercise-4--modernize-legacy-code)
(and in [Class 13, section 9](../../Lecture07/Materials/Class13-ModernAngular.md#9-old-angular-you-will-still-meet-slide-11)).
The legacy movie list loads its data the old way:

```ts
movies: Movie[] = [];
loading = true;

ngOnInit() {
  this.movieService.getMovies().subscribe((movies) => {
    this.movies = movies;      // plain fields
    this.loading = false;
  });
}
```

The request succeeds — the Network tab shows it — but the page stays on **"Loading…"**
forever. Walk through the list above: the `subscribe` callback runs later, from the event
loop, not from a template event. `movies` and `loading` are plain fields, not signals. Nothing
tells Angular to look at the component again, so it does not.

We tried the obvious "fixes" on a real Angular 22 project:

| Attempt | Result |
|---|---|
| nothing (as written) | stays on "Loading…" |
| `changeDetection: ChangeDetectionStrategy.Eager` on the component | **still** "Loading…" — there is no zone.js to start a check, so turning off OnPush does not help |
| `this.cdr.markForCheck()` at the end of the callback | works — but you have to remember it in every callback |
| `movies = signal<Movie[]>([])`, `loading = signal(true)`, `.set(…)` in the callback | works |
| `httpResource` (Lecture 10) — no `subscribe` at all | works, and is the modern way |

The lesson generalizes: **any state the template shows belongs in a signal.** Then it does
not matter *where* the change comes from — a click, a timer, an HTTP response, a WebSocket —
Angular finds out, because the signal tells it.

---

## 8. Common mistakes (slide 10)

1. **Mutating an array or object inside a signal.** `this.items().push(x)` or
   `this.author().books = 31` changes the value, but the signal still holds the same
   reference, so nothing recomputes and the page does not update. Use `update` with a new
   array or object: `this.items.update((list) => [...list, x])`. Watch for the hidden
   mutators too: `sort`, `reverse`, `splice` — copy first (`[...list].sort(…)`).
2. **Forgetting the `()`.** `{{ count }}` shows `[Signal (count): 0]` (warning NG8109);
   `if (this.count > 5)` compares a function with a number (TypeScript catches that one);
   `computed(() => this.price * 2)` is a type error. Read a signal by calling it.
3. **A signal where a computed belongs.** Group 2's `name = signal(this.names[this.index()])`
   reads `index` once and never again. If a value can be calculated from other signals, it
   is a `computed`.
4. **An effect where a computed belongs.** `effect(() => this.b.set(f(this.a())))` is a
   computed written the long way, with a delay and an extra update. Effects are for things
   outside signals: storage, logging, browser APIs.
5. **Side effects inside a computed.** A computed may run any number of times, or not at
   all if nobody reads it. Keep it pure: no `set`, no HTTP, no `localStorage`.
6. **Creating an effect in a method.** `effect` needs an injection context: a field
   initializer or the constructor.
7. **Using a computed when the user needs to change the value.** Computed signals are
   read-only. A value that starts from other state but can be edited is a `linkedSignal`.
8. **Old code: plain properties changed in callbacks, relying on zone.js.** In a zoneless
   app, `this.loading = false` in a `subscribe`, `setTimeout` or `fetch().then` does not
   update the page — the "Loading…" bug. Turning off OnPush does not fix it. Put the state
   in signals.
9. **Ids from `Date.now()`.** Two items created in the same millisecond share an id, and
   `@for … track` breaks. Use a counter or `max + 1`, or `crypto.randomUUID()`.

---

## 9. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Signal** | a value that notifies Angular when it changes; read by calling it | `count = signal(0)` |
| **`asReadonly()`** | a view of a signal without `set`/`update` | services, Lecture 09 |
| **`computed`** | a read-only signal derived from other signals; lazy and memoized | `parity`, `visible` |
| **Dependency** | a signal that a computed, effect or template read last time it ran | section 3 |
| **Memoized** | the result is remembered until a dependency changes | Lecture 06, section 7 |
| **`linkedSignal`** | a writable signal that resets when its source changes | `selected` in `Authors` |
| **`effect`** | code that re-runs when the signals it reads change, for side effects | saving todos |
| **Injection context** | field initializers and the constructor of a component or service | where `effect` and `inject` work |
| **`untracked`** | read a signal without making it a dependency | section 3 |
| **`input` / `model`** | read-only / two-way signals passed by the parent | `StarRating` |
| **Change detection** | how Angular decides which parts of the page to update | section 7 |
| **zone.js** | the old library that triggered change detection after any async callback | old projects |
| **Zoneless** | change detection without zone.js, driven by signals and template events | default since v21 |
| **OnPush** | re-check a component only when its signals, inputs or events say so | default since v22 |
| **`markForCheck()`** | manually ask Angular to re-check a component | the legacy fix |
| **Immutable update** | change data by creating a new copy, not editing the old one | `[...list, x]`, `{ ...t, done }` |

---

## Further reading

- **Angular: Signals guide** — `signal`, `computed`, `effect`, `untracked` —
  <https://angular.dev/guide/signals>
- **Angular: linkedSignal** — <https://angular.dev/guide/signals/linked-signal>
- **Angular: Zoneless** — what changes without zone.js, and how to migrate —
  <https://angular.dev/guide/zoneless>
- **Angular: Skipping component subtrees (OnPush)** —
  <https://angular.dev/best-practices/skipping-subtrees>
- **Class 12 — Functional JavaScript**: immutability, memoization, and the state → render
  table that this class rebuilds — [Class12-FunctionalJavaScript.md](../../Lecture06/Materials/Class12-FunctionalJavaScript.md)
- **Class 09 — Asynchronous JavaScript**: the event loop, which is where your callbacks run —
  [Class09-AsynchronousJavaScript.md](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md)
- **Class 13 — Modern Angular**: zoneless, OnPush and old Angular —
  [Class13-ModernAngular.md](../../Lecture07/Materials/Class13-ModernAngular.md)
- **The quiz** — "What's the value?" in [Quiz/index.html](Quiz/index.html)

---

*Internet Programming · UACS · Lecture 08*
