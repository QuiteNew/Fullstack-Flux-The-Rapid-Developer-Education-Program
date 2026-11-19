# Class 15 — Components and Templates

Companion notes for `Class15-ComponentsTemplates.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

In [Class 13](../../Lecture07/Materials/Class13-ModernAngular.md) you met the pieces of an
Angular component: a class, a template, styles and the `@Component` decorator. This class is
about the **template** — the HTML side — and about how components fit together. By the end
you should be able to read any modern Angular template, split a page into small components
that talk to each other, and spot the mistakes an AI assistant (or an old tutorial) typically
makes.

Every example comes from the Lecture 08 solution project (`Lecture08/Exercises/solution`),
generated with **Angular CLI 22.2.5** as `ng new lecture08 --ai-config=claude-code --prefix=uacs`.
It builds without warnings and its 21 tests pass; every error message quoted below is the real
output of `ng build` with that version. The project's components are the ones you build in the
exercises: a counter, a todo list, a star rating, an authors table, two custom pipes and the
midterm, rebuilt in Angular.

Signals — `signal`, `computed`, `effect` and friends — are used everywhere here but explained
properly in [Class 16](Class16-Signals.md).

**Contents**

1. [Template syntax and data binding](#1-template-syntax-and-data-binding-slide-3)
2. [Control flow](#2-control-flow-slide-4)
3. [Templates are type-checked](#3-templates-are-type-checked-slide-5)
4. [Child components: inputs and outputs](#4-child-components-inputs-and-outputs-slide-6)
5. [Content projection](#5-content-projection-slide-7)
6. [Pipes](#6-pipes-slide-8)
7. [Styling components](#7-styling-components-slide-9)
8. [Reading a generated template](#8-reading-a-generated-template-slide-10)
9. [Common mistakes](#9-common-mistakes)
10. [Vocabulary](#10-vocabulary)

---

## 1. Template syntax and data binding (slide 3)

### Where we left off

This is the component you wrote in class last week (generated with `ng g c hello`, so the file
is `hello.ts`, the class is `Hello` and the selector is `uacs-hello` — the 2025 style guide
plus this course's `--prefix=uacs`):

```ts
export class Hello {
  name = signal('Wekoslav Stefanovski');
  changeName() { this.name.update((currentName) => `${currentName} - changed`); }
}
```

```html
<div>{{ name() }}</div>
<button (click)="changeName()">Change Name</button>
```

Two kinds of binding are already there: `{{ name() }}` puts data **into** the page, and
`(click)="…"` brings an event **out of** the page into the class. Everything else on this
slide is a variation of these two directions.

**Data binding** is the connection between the class and the template. In
[Class 04](../../Lecture02/Materials/Class04-DOM.md) you did this by hand: `textContent = …`
to show a value, `addEventListener` to react to the user. In a template you *declare* the
connection once, and Angular keeps it up to date.

### The five forms

| Syntax | Direction | Example from the solution |
|---|---|---|
| `{{ expression }}` | class → page (text) | `{{ count() }}` |
| `[property]="expression"` | class → page (DOM property) | `[disabled]="atMinimum()"` |
| `(event)="statement"` | page → class | `(click)="increment()"` |
| `[(value)]="signal"` | both ways | `[(value)]="lectures"` |
| `[class.x]`, `[style.y]` | class → page (one class / one style) | `[class.done]="todo.done"` |

### Interpolation

`{{ … }}` evaluates a TypeScript-like expression and inserts the result **as text**. It is
always text: if the value contains `<b>`, the user sees the characters `<b>`, not bold text.
That is the same protection as using `textContent` instead of `innerHTML` in Class 04, and it is
why Angular templates are safe from HTML injection by default.

```html
<span card-title>Todo list ({{ remaining() }} of {{ todos().length }} left)</span>
<td>{{ author.alive ? '✓' : '' }}</td>
```

Expressions can call methods, read properties and use `?:` and `??`, but cannot assign. Keep
them cheap — they run every time Angular checks the component. A `.filter(...)` inside `{{ }}`
belongs in a `computed` in the class.

### Property binding

`[property]="expression"` sets a **DOM property** of the element — the JavaScript property,
not the HTML attribute:

```html
<button type="button" (click)="reset()" [disabled]="count() === 0">Reset</button>
<input type="checkbox" [checked]="todo.done" (change)="toggle(todo.id)" />
<option [value]="n">{{ n }}</option>
```

Without the brackets the value is a plain string: `disabled="count() === 0"` would set the
attribute to that literal text (and a button with any `disabled` attribute is disabled).

**Property versus attribute.** Most HTML attributes have a matching DOM property (`id`,
`value`, `disabled`, `src`, `href`). Some do not, and then you need `[attr.name]`:

`<td [colspan]="n">` fails the build with
`NG8002: Can't bind to 'colspan' since it isn't a known property of 'td'`;
`<td [attr.colspan]="n">` works. (The DOM property is `colSpan`, with a capital S.) The solution uses `[attr.…]` for ARIA
attributes too — `[attr.aria-label]`, `[attr.aria-pressed]`, `[attr.aria-sort]`. In
Angular 22, `[aria-label]="…"` also compiles, but `[attr.aria-label]` works in every version
and makes it obvious that you are setting an attribute. If the value is `null`, `[attr.x]`
**removes** the attribute — that is how `ariaSort()` in the midterm leaves `aria-sort` off the
columns that are not sorted.

### Event binding

`(event)="statement"` runs the statement when the DOM event fires — the template version of
`addEventListener`
([Class 04, section 5](../../Lecture02/Materials/Class04-DOM.md#5-handling-events-slide-7)).
The event object is available as `$event`:

```html
<form (submit)="$event.preventDefault(); add(text)">
```

Statements can contain several calls separated by `;`, and in Angular 22 they can contain
arrow functions, so a one-liner does not need a method:

```html
<button (click)="count.update(n => n + 1)">+1</button>
```

Use that for tiny things; anything longer belongs in a method with a name. Key filters work
too: `(keydown.enter)="add()"` fires only on Enter.

### Template reference variables

`#name` on an element creates a variable that refers to that element, usable anywhere in the
template. It is the cleanest way to read an input's value without digging through `$event`:

```html
<label>Name <input #name (input)="nameFilter.set(name.value)" /></label>
<label><input #alive type="checkbox" (change)="aliveOnly.set(alive.checked)" /> alive only</label>
```

`name` is typed as `HTMLInputElement`, so `name.value` and `alive.checked` are type-checked. The
alternative you will see in AI answers and older code is
`(input)="nameFilter.set($any($event.target).value)"` — `$any` switches the type checker off,
which is exactly what you do not want. The todo list passes the whole element to a method:
`<input #text required />` and `(submit)="…; add(text)"`, with
`add(input: HTMLInputElement)` reading `input.value` and clearing it afterwards.

### Two-way binding

`[(value)]="lectures"` — the "banana in a box" — is a property binding and an event binding
together: the parent shows the value *and* the child can change it. You bind the **signal
itself**, without parentheses. Section 4 shows how the child side works.

### Class and style bindings

```html
<li [class.done]="todo.done">                 <!-- add class "done" when true -->
<tr [class.selected]="author.name === selected()">
<div [style.width.px]="barWidth()">           <!-- width: 120px -->
<p [style.color]="late() ? 'red' : null">     <!-- null removes the style -->
```

For several at once, bind an object:

```html
<li [class]="{ done: todo.done, urgent: todo.urgent }">
<div [style]="{ 'font-size.rem': 1.2, color: textColor() }">
```

A class that is written plainly (`class="star"`) and one that is bound (`[class.filled]`) live
happily together on the same element — the star rating does exactly that.

---

## 2. Control flow (slide 4)

Templates need conditions and loops. Since Angular 17 they are built into the template
language as **blocks** starting with `@`.

### `@if`, `@else if`, `@else`

```html
@if (todos().length === 0) {
  <p>Nothing to do.</p>
} @else if (remaining() === 0) {
  <p>All done!</p>
} @else {
  <p>{{ remaining() }} left.</p>
}
```

When the condition is false, the elements are **not in the DOM at all** — not hidden, not
there. `@if (selectedAuthor(); as author) { … }` gives the tested value a name.

### `@for` and `track`

```html
<ul>
  @for (todo of todos(); track todo.id) {
    <li [class.done]="todo.done">{{ todo.text }}</li>
  } @empty {
    <li>Nothing to do.</li>
  }
</ul>
```

`track` is **required**. Without it the build fails:

```
NG5002: @for loop must have a "track" expression
```

`track` tells Angular how to recognise an item between two renders. When the list changes —
an item added, removed, re-sorted — Angular compares the tracked keys, keeps the DOM elements
whose key is still there, moves them if needed, and creates or removes only the rest. Your
`render()` in Lecture 06 threw every row away and rebuilt it; `track` is how Angular avoids
that. It also means focus, the cursor position in an input and CSS animations survive the
update.

What to track:

| Data | Track by | Example |
|---|---|---|
| objects with an id | the id | `track todo.id`, `track row.author.id` |
| objects with another unique key | that key | `track author.name`, `track column.key` |
| a list of unique strings or numbers | the value | `track n`, `track star` |
| a fixed list that never changes | `$index` is acceptable | — |

`track $index` on a list that can be sorted or filtered is the classic mistake: after sorting,
item 0 is a different item, but Angular thinks it is the same one and reuses its DOM. Track
the identity of the item, not its position. And the key must be **unique** — that is why the
todo list computes ids as "highest so far + 1" rather than `Date.now()` (two todos added in the
same millisecond would get the same id, and then `track` can no longer tell those two apart —
Angular may reuse the wrong DOM element for one of them).

`@empty` is shown when the list has no items — no extra `@if` needed.

Inside `@for` you also get implicit variables: `$index`, `$count`, `$first`, `$last`, `$even`
and `$odd` — for example `[class.striped]="$odd"`.

### `@switch`

```html
@switch (book.type) {
  @case ('Novel') { <span>📕</span> }
  @case ('Collection') { <span>📚</span> }
  @default { <span>📄</span> }
}
```

It compares with `===`. There is no fall-through between cases (no `break` needed), and
`@default` is optional.

### `@let`

`@let` declares a read-only variable in the template. The authors table uses it to read the
`visible()` signal once and then use the result in several places:

```html
@let rows = visible();
<table>
  …
  @for (author of rows; track author.name) { … }
</table>
<p>Showing {{ rows.length }} of {{ all().length }}</p>
```

A `@let` variable is visible from where it is declared to the end of its block. It is a
convenience for the template; real calculations still belong in a `computed` in the class.

### What these replace

| Old (structural directives) | New (built-in blocks) |
|---|---|
| `<li *ngIf="x">` | `@if (x) { <li> }` |
| `<li *ngIf="x; else other">` + `<ng-template #other>` | `@if (x) { … } @else { … }` |
| `<li *ngFor="let t of todos; trackBy: byId">` | `@for (t of todos(); track t.id) { <li> }` |
| `[ngSwitch]` / `*ngSwitchCase` / `*ngSwitchDefault` | `@switch` / `@case` / `@default` |

The old directives still exist (deprecated) and you will meet them in older code and AI answers
([Class 14, section 7](../../Lecture07/Materials/Class14-DevelopingWithAI.md#7-spotting-outdated-code-slide-9)).
In a standalone component they also need an import (`NgFor`, `NgIf` or `CommonModule`). Forget
that, and you get something worse than an error:

```html
<li *ngFor="let todo of todos()">{{ todo.text }}</li>
```

builds with only a **warning** (NG8103), and renders **nothing** — the page contains just an
empty `<!--container-->` comment. The browser console does show an error at runtime (NG0303:
"Can't bind to 'ngForOf' since it isn't a known property of 'li'"), but only if you look. Read
your build warnings — and keep the console open.

---

## 3. Templates are type-checked (slide 5)

The template is compiled, not just pasted into the page. The Angular compiler turns each
template into TypeScript code and type-checks it together with the class. In Angular 22 this
**strict template checking** is on by default — the generated `tsconfig.json` does not even
mention `strictTemplates`; you would have to set it to `false` to switch it off. Don't.

What that buys you, with examples from the solution:

| Mistake in the template | What happens |
|---|---|
| `{{ todo.txt }}` (it is `text`) | build fails: `Property 'txt' does not exist on type 'Todo'` |
| `(click)="incremnt()"` | build fails: the method does not exist |
| `[max]="'10'"` on `<uacs-star-rating>` | build fails: `string` is not assignable to `number` |
| `max="10"` (no brackets) | build fails for the same reason — a plain attribute is a string |
| `[colspan]` on a `<td>` | `NG8002: Can't bind to 'colspan'…` |
| `@for` with no `track` | `NG5002: @for loop must have a "track" expression` |
| `<uacs-card>` not in `imports` | `'uacs-card' is not a known element` |

This is the same deal as TypeScript itself
([Class 07, section 2](../../Lecture04/Materials/Class07-TypeScriptFundamentals.md#2-why-use-typescript-slide-4)):
mistakes are found **when you build**, by the compiler, not by a user clicking the one button
you forgot to test.

### Warnings matter too

Some mistakes compile but are almost certainly wrong, and Angular reports them as warnings
("extended diagnostics"). The most common one: forgetting the parentheses on a signal.

```html
<p>{{ count }}</p>
```

This builds — with warnings NG8109 (`count is a function and should be invoked: count()`) and
NG8117 — and in development the page shows `[Signal (count): 0]` instead of `0`. The `*ngFor`
without an import from section 2 is another one (NG8103). A clean build has **zero** warnings;
treat every warning as a bug.

### The target is ES2022

One surprise that is not about templates but about TypeScript: a new Angular 22 project
compiles for **ES2022**. `Array.prototype.toSorted` is ES2023, so code from
[Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda)
like `authors.toSorted(byName)` fails with `TS2550` (the property does not exist on the target
library). The solution sorts a copy instead:

```ts
return [...author.books].sort((a, b) => b.year - a.year);   // copy, then sort the copy
```

In the authors table, `.filter(...).sort(...)` is safe too: `filter()` already made a new array.

### A free test for AI-generated code

An AI assistant can produce a template that *looks* right but uses a property that does not
exist, binds a string where a number is needed, or uses `*ngFor` without importing it. Strict
templates catch the first two for free. So after any generated change: **run `ng build`, read
every error and every warning**, and only then look at the page.

---

## 4. Child components: inputs and outputs (slide 6)

### Composition

A page is a tree of components: `App` contains `RatingDemo`, which contains a `Card` and two
`StarRating`s. This is **composition** — building something out of smaller parts that each do
one job — the "has a" relationship from
[Class 11, section 8](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#8-criticisms-of-oop-slide-9).
Angular components never inherit from each other to share behaviour; they contain each other.

To use a child, add its class to `imports` (`imports: [Card, StarRating]`) and put its
selector in the template. `RatingDemo` owns two signals, `lectures = signal(4)` and
`exercises = signal(0)`:

```html
<uacs-star-rating label="Lectures" [(value)]="lectures" (cleared)="log('lectures cleared')" />
<uacs-star-rating label="Exercises" [max]="10" [(value)]="exercises" (cleared)="log('exercises cleared')" />
<p>Lectures {{ lectures() }}/5 · Exercises {{ exercises() }}/10 · Average {{ average() }}</p>
```

Data flows **down** through inputs (`label`, `[max]`); events flow **up** through outputs
(`(cleared)`); `[(value)]` goes both ways.

### The child

```ts
export class StarRating {
  readonly max = input(5);                 // input: set by the parent, read-only here
  readonly label = input('Rating');
  readonly value = model(0);               // model: the parent binds it with [(value)]
  readonly cleared = output<void>();       // output: an event for the parent

  protected readonly stars = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));

  protected rate(star: number): void {
    this.value.set(star);                  // writes back to the parent's signal
  }

  protected clear(): void {
    this.value.set(0);
    this.cleared.emit();
  }
}
```

Inputs, outputs and models are `public` (no `protected`) — they are the component's public API.

### `input()` and `input.required()`

| Declaration | Type | Parent must bind it? |
|---|---|---|
| `input(5)` | `InputSignal<number>` | no — default 5 |
| `input('Rating')` | `InputSignal<string>` | no — default `'Rating'` |
| `input<string>()` | `InputSignal<string \| undefined>` | no — default `undefined` |
| `input.required<Author>()` | `InputSignal<Author>` | **yes** — the build fails otherwise |

An input **is a signal**: read it with `max()`, use it in a `computed` (like `stars` above),
and the component updates automatically when the parent passes a new value. It is
**read-only** inside the child — there is no `this.max.set(…)`. The parent owns that value.

Binding from the parent:

```html
<uacs-star-rating label="Lectures" />     <!-- static string: no brackets needed -->
<uacs-star-rating [max]="10" />           <!-- a number: brackets, so 10 is an expression -->
<uacs-star-rating [label]="title()" />    <!-- a value from the parent's state -->
```

Use `input.required` whenever a component makes no sense without the value — an
`<uacs-author-row>` without an author. Then you do not need `undefined` checks inside, and
forgetting it in the parent is a build error instead of an empty row.

### `output()` and `emit()`

```ts
readonly selected = output<Author>();       // output<void>() for an event with no data
this.selected.emit(author);
```

The parent listens with the same `( )` syntax as a DOM event, and `$event` is whatever was
emitted:

```html
<uacs-star-rating (cleared)="log('lectures cleared')" />
<uacs-author-list (selected)="current.set($event)" />
```

Outputs are not signals; they are events. Name them after **what happened** (`cleared`,
`selected`, `deleted`), not after what the parent should do about it.

### `model()` — two-way binding between parent and child

Sometimes the child needs to *change* a value the parent owns: a rating, a toggle, a
date picker. `model()` is an input that the child may also write — `this.value.set(star)` is
allowed. The parent binds it with `[(value)]="lectures"`, passing **its own signal**. When the
child calls `this.value.set(3)`, the parent's `lectures` signal becomes 3, and
everything in the parent that reads `lectures()` — the text, the `average` computed —
updates. There is still one owner of the state (the parent); the model just gives the child
permission to change it.

Pass the signal, not its value. `[(value)]="lectures()"` fails with
`NG5002: Unsupported expression in a two-way binding` — `lectures()` is a number, and you cannot
write back into a number.

### Choosing

| Need | Use |
|---|---|
| the child displays something the parent gives it | `input()` |
| the child must have it to work | `input.required()` |
| the child reports that something happened | `output()` |
| the child edits a value the parent owns | `model()` with `[(…)]` |

If you find yourself writing an input **and** an output that just set the same value, it
should probably be a `model()`.

---

## 5. Content projection (slide 7)

Inputs pass **data** into a child. Sometimes you want to pass **markup** instead: a card that
can hold anything, a dialog with your own buttons, a page layout with a header and a body.
That is **content projection**: whatever the parent writes *between* the child's tags is
placed where the child puts `<ng-content />`.

The solution's `Card` frames every exercise:

```ts
@Component({
  selector: 'uacs-card',
  template: `
    <section class="card">
      <header>
        <ng-content select="[card-title]" />
      </header>
      <ng-content />
    </section>
  `,
  styles: `:host { display: block; margin: 1rem 0; }  /* … */`,
})
export class Card {}
```

And the counter uses it:

```html
<uacs-card>
  <span card-title>Counter</span>
  <p class="count" aria-live="polite">{{ count() }}</p>
  <button type="button" (click)="increment()">+1</button>
</uacs-card>
```

`Card` has no inputs and no logic. The `<span card-title>` goes into the header slot; everything
else goes into the default `<ng-content />`.

### Named slots with `select`

`select` takes a CSS selector, matched against the **top-level** elements the parent passes:

| `select` | Matches |
|---|---|
| `select="[card-title]"` | elements with a `card-title` attribute |
| `select="header"` | `<header>` elements |
| `select=".actions"` | elements with class `actions` |
| (no `select`) | everything that no other slot took |

An attribute selector like `[card-title]` is the usual choice: it says what the element is
*for* and does not care what tag it is.

Anything inside `<ng-content>…</ng-content>` is **fallback** content, shown when the parent
passes nothing for that slot. Typical uses: **cards** (like `Card`), **dialogs** (title, body
and action-button slots) and **layouts** (sidebar and main slots).

### Content belongs to the parent

The projected elements are created by the **parent**, in the parent's template, with the
parent's data and the parent's styles. In the counter, `{{ count() }}` and `(click)="increment()"`
refer to `Counter`, not to `Card`. The card only decides *where* they appear. (A consequence:
the parent creates the content even if the child decides not to show a slot.)

Input or projection? If it is **data** the child formats (a number, an author), use an input.
If it is **markup** the parent wants to control (a title with an icon, a set of buttons), use
projection.

---

## 6. Pipes (slide 8)

A **pipe** transforms a value for display, in the template, with `|`:

```html
{{ today | date }}                 <!-- Nov 15, 2026 -->
{{ price | currency: 'EUR' }}      <!-- €1,234.50 -->
```

The value in the class stays what it is (a `Date`, a number); only what the user sees is
formatted. That keeps formatting out of your data and out of your class.

### Built-in pipes

| Pipe | Example | Shows |
|---|---|---|
| `date` | `{{ born \| date: 'd MMM y' }}` | 15 Nov 1954 |
| `currency` | `{{ 1234.5 \| currency: 'EUR' }}` | €1,234.50 |
| `number` | `{{ 3.14159 \| number: '1.0-2' }}` | 3.14 |
| `percent` | `{{ 0.85 \| percent }}` | 85% |
| `uppercase`, `lowercase`, `titlecase` | `{{ 'ursula' \| titlecase }}` | Ursula |
| `json` | `{{ author \| json }}` | the object as JSON — for debugging |
| `async` | `{{ data$ \| async }}` | the latest value of an Observable or Promise |

In a standalone component, each pipe you use must be in `imports`, just like a component:
`imports: [DatePipe, CurrencyPipe]` (from `@angular/common`). Forget it and the build tells you
the pipe could not be found.

`number: '1.0-2'` means "at least 1 digit before the point, between 0 and 2 after". `async`
matters later, when data comes from HTTP.

### Parameters and chaining

Parameters follow the pipe name, separated by `:`. Pipes chain left to right:

```html
{{ born | date: 'MMMM y' | uppercase }}      <!-- NOVEMBER 1954 -->
{{ 2 | plural: 'child': 'children' }}         <!-- 2 children -->
```

### Custom pipes

`ng g pipe pipes/plural` creates `plural-pipe.ts` with a class `PluralPipe`. The solution's
version:

```ts
import { Pipe, PipeTransform } from '@angular/core';
import { plural, summarize } from './plural';

@Pipe({ name: 'plural' })
export class PluralPipe implements PipeTransform {
  transform(count: number, singular: string, pluralForm?: string): string {
    return plural(count, singular, pluralForm);
  }
}

// SummaryPipe ('summary') is the same, calling summarize(counts).
```

`transform`'s first parameter is the value to the left of `|`; the rest are the `:` parameters.
The midterm uses both:

```html
<button …>{{ row.counts | summary }}</button>      <!-- 3 Novels, 2 Novellas and 1 Collection -->
<p>Showing {{ shown.length }} of {{ rows().length | plural: 'author' }}</p>
```

Notice that the pipes contain **no logic**. The work is done by two plain functions in
`plural.ts`, `plural(count, singular, pluralForm = singular + 's')` and `summarize(counts)`.
Adding an "s" is wrong for many words ("child", "Non-Fiction"), so the plural can be given
explicitly. And because the logic is in plain functions, `plural.spec.ts` tests it without
Angular at all.

### Pipes are pure functions

A pipe should be a **pure function**
([Class 12, section 5](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#5-pure-functions-slide-7)):
same input, same output, no side effects. Angular relies on that. By default a pipe is
**pure**: Angular calls `transform()` again **only when the input changes** — and "changes"
means a different value for primitives, a different **reference** for objects and arrays.

```ts
this.counts()['Novel']++;                                        // same object: pipe not re-run
this.counts.update((c) => ({ ...c, Novel: c['Novel'] + 1 }));   // new object: pipe re-runs
```

Another reason for the immutable updates from Class 12. (There is a `pure: false` option that
re-runs the pipe on every check. You will almost never need it; fix the mutation instead.)

**Pipe or computed?** Both turn data into something to show. Use a **pipe** for *formatting* that is reused across
components (dates, plurals, currencies). Use a **`computed`** for *derived state* specific to
one component (filtered and sorted rows, totals) — see [Class 16](Class16-Signals.md).

---

## 7. Styling components (slide 9)

### Scoped styles

Styles in a component's `styles` (or `styleUrl` file) apply **only to that component's
template**. The `.star` rule in `StarRating` cannot affect anything else on the page, and a
`button { … }` rule in `Counter` styles only the counter's buttons.

Angular does this by adding generated attributes (like `_ngcontent-abc-c12`, visible in
DevTools) to the component's elements and rewriting the CSS selectors to match them.

That also means a component **cannot** style the inside of its children, and projected
content is styled by the **parent** whose template it comes from.

### `:host`

`:host` selects the component's own element — the `<uacs-card>` tag itself:

```css
:host { display: block; margin: 1rem 0; }
```

This line matters: a custom element is `display: inline` by default, which makes margins and
widths behave strangely. Most components that represent a box want `:host { display: block; }`.
`:host(.compact)` styles the host only when it has a class.

### Global styles

`src/styles.css` is **global**: fonts, colours, CSS variables, a reset — things for the whole
app. Everything else goes in components. If you find yourself writing `.todo-list li` in
`styles.css`, it belongs in the todo list component.

You may see `::ng-deep` in older code, to push styles into children. It is deprecated; set a
CSS variable in the parent and read it in the child instead.

### `[class]` and `[style]` instead of `ngClass` and `ngStyle`

| Old | New |
|---|---|
| `[ngClass]="{ done: todo.done }"` | `[class.done]="todo.done"` or `[class]="{ done: todo.done }"` |
| `[ngStyle]="{ 'width.px': w }"` | `[style.width.px]="w"` or `[style]="{ 'width.px': w }"` |

The built-in bindings do the same job, need no import, and are what the Angular style guide
recommends. `ngClass` and `ngStyle` are a sign of old code or an old-fashioned AI answer.

---

## 8. Reading a generated template (slide 10)

You will get a lot of templates from AI assistants. They usually *look* fine. Here is what to
check, in order — most of it in a minute.

### The checklist

1. **Does it build without warnings?** Run `ng build`. Errors are obvious; warnings like
   NG8103 and NG8109 are the ones that get missed.
2. **Old control flow?** `*ngIf`, `*ngFor`, `*ngSwitch`, `ng-template` with `else` → rewrite
   with `@if`, `@for`, `@switch`.
3. **Old APIs?** `@Input()`, `@Output() … = new EventEmitter()`, `ngClass`, `ngStyle`,
   `NgModule`, `CommonModule` → `input()`, `output()`, `[class]`, `[style]`, standalone imports
   ([Class 13, section 9](../../Lecture07/Materials/Class13-ModernAngular.md#9-old-angular-you-will-still-meet-slide-11)).
4. **Does every `@for` have a meaningful `track`?** An id or a unique key, not `$index` on a
   list that can be sorted, filtered or edited.
5. **Signals read with `()`?** `{{ count() }}`, not `{{ count }}`. Two-way bindings pass the
   signal: `[(value)]="rating"`.
6. **Logic that belongs in the class?** Long expressions, `.filter`/`.sort`/`.map` in the
   template, methods that compute things called from `{{ }}` → a `computed` or a pipe.
7. **Type escapes?** `$any(...)`, `as any` → use a template reference variable or fix the type.
8. **Accessible?** Every input has a `<label>`; clickable things are `<button type="button">`,
   not `<div (click)>` (a `div` cannot be reached with the keyboard); icon-only buttons (✕, ★)
   have an `[attr.aria-label]`; images have meaningful `alt` text; status that changes on its
   own has `aria-live`, like the counter.

### "AI wrote this template — what's wrong?"

Asked for "a list of todos with a remove button and a rating per todo", an assistant
produced:

```html
<div *ngFor="let todo of todos()">
  <input type="checkbox" [checked]="todo.done" (change)="todo.done = !todo.done" />
  <span [ngClass]="{ done: todo.done }">{{ todo.text }}</span>
  <uacs-star-rating [(value)]="todo.rating()" />
  <div class="x" (click)="remove(todo.id)">✕</div>
</div>
<p *ngIf="todos().filter(t => !t.done).length > 0">
  {{ todos().filter(t => !t.done).length }} left of {{ total }}
</p>
<img src="{{ logo }}">
```

What a review finds:

| Problem | Why it matters | Fix |
|---|---|---|
| `*ngFor`, `*ngIf` | old syntax; without `NgFor`/`NgIf` imported, the list renders nothing (a build warning, NG8103, and a console error, NG0303) | `@for (todo of todos(); track todo.id) { … } @empty { … }` and `@if` |
| no `track` | the `@for` version would not even build (NG5002) | `track todo.id` |
| `todo.done = !todo.done` | mutates the object inside the signal; nothing reacts | `(change)="toggle(todo.id)"` with an immutable update |
| `[ngClass]` | old; needs an import | `[class.done]="todo.done"` |
| `[(value)]="todo.rating()"` | `NG5002: Unsupported expression in a two-way binding` | bind a signal, or use `[value]` + `(valueChange)` |
| `<div (click)>` for remove | not focusable, not announced as a button | `<button type="button" [attr.aria-label]="'Remove ' + todo.text">` |
| `.filter(...)` twice in the template | logic in the template, computed on every check | `remaining = computed(...)` in the class |
| `{{ total }}` | if `total` is a signal: NG8109 warning and `[Signal (total): …]` on the page | `{{ total() }}` |
| checkbox without a label | a screen reader announces just "checkbox" | wrap it in `<label>` with the text |
| `<img>` without `alt` | inaccessible | `[src]="logo" alt="Course logo"` |

Compare with the solution's `TodoList` template (section 1): every item on this list is
handled there. Reviewing is the skill — the assistant writes faster than you, but you are the
one who has to know what correct looks like
([Class 14](../../Lecture07/Materials/Class14-DevelopingWithAI.md)).

---

## 9. Common mistakes

1. **Forgetting `()` on a signal in a template.** `{{ count }}` builds with warnings and shows
   `[Signal (count): 0]`. Read every signal with `count()`.
2. **Calling the signal in a two-way binding.** `[(value)]="rating()"` is NG5002. Pass the
   signal: `[(value)]="rating"`.
3. **`@for` without `track`, or with `track $index` on a changing list.** Track a unique
   identity.
4. **Mutating data instead of replacing it.** `push`, `item.done = true`,
   `counts['Novel']++` — signals and pure pipes see the same reference and do nothing. Use
   `update` with a new array or object.
5. **Binding to an attribute as if it were a property.** `[colspan]` is NG8002; use
   `[attr.colspan]`.
6. **Forgetting the brackets for a non-string input.** `max="10"` is the string `"10"` — a
   build error for a number input; `[max]="10"` passes the number.
7. **Using a component or pipe without adding it to `imports`.** Components and pipes fail the
   build; old structural directives like `*ngFor` only warn at build time, then render nothing
   (the console shows NG0303).
8. **Trying to set an input inside the child.** Inputs are read-only. If the child must change
   the value, it is a `model()` (or the child emits an output and the parent changes it).
9. **Putting logic in the template.** Filtering, sorting, counting → a `computed` in the class.
10. **`toSorted` in an Angular 22 project.** The target is ES2022, so it does not compile
    (TS2550). Use `[...list].sort(...)`, or sort the result of `filter()`.
11. **`$any($event.target).value` and clickable `div`s.** Use `#name` + `name.value`, and
    `<button type="button">`.

---

## 10. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Data binding** | the connection between class and template | all of section 1 |
| **Interpolation** | `{{ expr }}` — a value as text | `{{ count() }}` |
| **Property binding** | `[prop]="expr"` — sets a DOM property | `[disabled]="atMinimum()"` |
| **Event binding** | `(event)="statement"` — runs code on an event | `(click)="increment()"` |
| **Two-way binding** | `[(x)]="signal"` — property + event together | `[(value)]="lectures"` |
| **Template reference variable** | `#name` — a name for an element in the template | `#text`, `#alive` |
| **Control flow block** | `@if`, `@for`, `@switch`, `@let` | every template |
| **`track`** | how `@for` recognises an item between renders | `track todo.id` |
| **Strict templates** | type-checking templates at build time | on by default in v22 |
| **Input** | a read-only signal set by the parent | `input(5)`, `input.required<Author>()` |
| **Output** | an event the child emits to the parent | `output<void>()`, `emit()` |
| **Model** | an input the child may also write; bound with `[( )]` | `model(0)` |
| **Composition** | building components out of other components | `RatingDemo` → `StarRating` |
| **Content projection** | placing the parent's markup inside the child | `<ng-content />` |
| **Pipe** | a transformation for display, used with `\|` | `date`, `plural`, `summary` |
| **Pure pipe** | re-run only when its input value or reference changes | every pipe by default |
| **View encapsulation** | scoping a component's styles to its own template | `_ngcontent-…` attributes |
| **`:host`** | CSS selector for the component's own element | `Card` |

---

## Further reading

- **Angular: Templates** — binding, control flow, `@let`, template variables —
  <https://angular.dev/guide/templates>
- **Angular: Control flow** — <https://angular.dev/guide/templates/control-flow>
- **Angular: Inputs** and **Outputs** — <https://angular.dev/guide/components/inputs>,
  <https://angular.dev/guide/components/outputs>
- **Angular: Content projection** — <https://angular.dev/guide/components/content-projection>
- **Angular: Pipes** — <https://angular.dev/guide/templates/pipes>
- **Angular: Styling components** — <https://angular.dev/guide/components/styling>
- **Angular: Extended diagnostics** — what each NG8xxx warning means —
  <https://angular.dev/extended-diagnostics>
- **web.dev: Learn Accessibility** — labels, buttons, alt text —
  <https://web.dev/learn/accessibility>

---

*Internet Programming · UACS · Lecture 08*
