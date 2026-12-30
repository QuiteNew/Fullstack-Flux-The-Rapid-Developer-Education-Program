# Class 17 — Services and Dependency Injection

Companion notes for `Class17-ServicesDI.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

[Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md) was about what a component
looks like, and [Class 16](../../Lecture08/Materials/Class16-Signals.md) was about the state a
component keeps. Both classes kept that state **inside a component**. This class moves it out:
into **services**, small classes that hold data and logic, which Angular creates for you and
hands to any component that asks. The mechanism that does the handing is **dependency
injection** (DI). At the end we look at **directives**, the third kind of class Angular builds
for you, which add behaviour to an element without being a component.

As before, nothing here is completely new. A service shared by the whole app is Lecture 06's
**Singleton**; the injector that creates it is Lecture 06's **Factory**; swapping a real
dependency for a fake one is what you did to `fetch` in Lecture 05's exercises; and the way a
service updates its state is Lecture 06's immutability, again.

Every DI example that prints something was run in Node with **`@angular/core` 22.2.6** (the
injector works outside the browser, like signals did), and the output shown is the real output.
The component code is quoted from this lecture's solution app in
[`../Exercises/solution`](../Exercises/solution) (Angular 22.2.6, CLI 22.2.7, created with
`ng new lecture09 --ai-config=claude-code --prefix=uacs`), which builds and passes its tests.
The routing parts of that app belong to [Class 18](Class18-Routing.md). To test yourself, the
quiz **"Which instance?"** in [`Quiz/index.html`](Quiz/index.html) asks, for a dozen setups,
which components share an instance and which get their own.

**Contents**

1. [Why services?](#1-why-services-slide-3)
2. [Dependency injection](#2-dependency-injection-slide-4)
3. [Creating a service](#3-creating-a-service-slide-5)
4. [inject()](#4-inject-slide-6)
5. [State in a service](#5-state-in-a-service-slide-7)
6. [Providers and scope](#6-providers-and-scope-slide-8)
7. [Directives](#7-directives-slide-9)
8. [A custom directive](#8-a-custom-directive-slide-10)
9. [Common mistakes](#9-common-mistakes)
10. [Vocabulary](#10-vocabulary)

---

## 1. Why services? (slide 3)

### Your own code, from last week

In Lecture 08's class, Group 1 built a todo list with a child component for each todo
(`Lecture08/Exercises/Group1/exercise-two`). All the state lives in the root component:

```ts
export class App {
  todos = signal<Todo[]>([]);
  todoCount = computed(() => this.todos().length);
  completedCount = computed(() => this.todos().filter((todo) => todo.completed).length);
  // ... currentTask, addTodo() ...

  updateTodo(index: number, updatedTodo: Todo) {
    this.todos.update((items) =>
      items.map((item, i) => (i === index ? updatedTodo : item)),
    );
  }
}
```

```html
@for (todo of todos(); track $index) {
  <app-todo-item [todo]="todo" (todoChange)="updateTodo($index, $event!)" />
}
<div> {{ todoCount() }} todos total</div>
<div> {{ completedCount() }} todos completed</div>
```

The child, `TodoItem`, receives the todo as a two-way `model`
(`todo = model.required<Todo>()`), and its template is:

```html
@let value = todo();

<p>{{ value.text }}</p>
<input type="checkbox" [(ngModel)]="value.completed" (ngModelChange)="todo.set(value)" />

<p> {{ todo() | json }}</p>
```

`updateTodo` in the parent is written correctly: it builds a new array with `map`. The
`completedCount` computed is correct too. And yet, if you run it, add a todo and tick it:

- the JSON under the item says `"completed": true`;
- the counter below the list still says **0 todos completed**;
- add another todo, and the counter suddenly jumps to **1**.

### Why the counter does not move

Follow the click:

1. `[(ngModel)]="value.completed"` writes `true` **into the object** `value`. That object is
   the very same object that sits inside the parent's `todos` array. Nothing new was created;
   an existing object was changed in place — a **mutation**.
2. `todo.set(value)` sets the model to… the object it already holds. A signal compares the old
   and the new value with `Object.is`
   ([Class 16, section 2](../../Lecture08/Materials/Class16-Signals.md#2-signal-slide-4)).
   Same reference, so as far as the signal is concerned **nothing changed**.
3. A `model` only emits `todoChange` when its value actually changes. It did not, so
   `todoChange` never fires, `updateTodo` never runs, and the parent's `todos` signal is never
   set.
4. `completedCount` depends on `todos`. `todos` did not notify anybody, so `completedCount`
   keeps its memoized `0`.
5. The child's JSON line *is* updated: the click was an event in the child's template, so
   Angular re-checked it, and `value.completed` really is `true` now. Adding a todo later
   builds a new array, `completedCount` recomputes, finds the mutated object, and counts it.

Here is the model part on its own, in Node, with a listener standing in for
`(todoChange)`:

```ts
const todo = model({ text: 'Read the notes', completed: false });
todo.subscribe((t) => console.log('todoChange emitted:', JSON.stringify(t)));

const value = todo();
value.completed = true;
todo.set(value);
console.log('after set(same object)');
todo.set({ ...value });
console.log('after set(copy)');
```

```text
after set(same object)
todoChange emitted: {"text":"Read the notes","completed":true}
after set(copy)
```

Setting the same object back emits nothing; setting a **copy** emits. (The same experiment on
the parent's `todos` signal prints `0`, then `true 0` after the mutation, and `1` only after a
new todo is added.) It is Class 16's first common mistake — *mutating an object inside a
signal* — with the twist that `ngModel` did the mutating, so it is easy not to notice.

The smallest fix is to set a copy (`todo.set({ ...value, completed: $event })`, with a one-way
`[ngModel]`). But step back: why does a
checkbox in a list item have to send an object up through an output, so that the parent can
find it by index and put it back? Because the parent **owns** the list, and the only way for a
child to change state it does not own is to ask the owner. Every new component that needs the
list — a counter in the header, a filter, a details page — needs another input, another output,
another handler in `App`.

There is also a second, quieter problem in the same template: `track $index`.
[Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#2-control-flow-slide-4)
warned that `$index` is only safe for a list that never changes. Remove the first todo and
every other todo moves up one index, so Angular thinks they all changed. Track an id.

Group 2's version (`Lecture08/Exercises/Group2/exercise-two`) has ids, a `maxId` computed and
a correct, immutable `removeTodo(id)`. That is good code, and it is about to move house: it
does not belong to `App`; `App` was just the only place several components could reach it.

### Components show things; services do things

The rule of thumb for this lecture:

- A **component** owns a piece of the screen. Its job is to show data and to turn the user's
  clicks into calls.
- A **service** owns data and logic that are not tied to one piece of the screen. Its job is to
  *do* things: keep the todo list, talk to the server, remember who is logged in.

Typical services:

| Service | What it does |
|---|---|
| a **store** | holds shared state (the todo list, the cart) and the methods that change it |
| **data access** | `fetch`/HTTP calls to an API, and turning the JSON into typed objects |
| **logging** | one place for messages and errors, so you can change where they go |
| **configuration** | the API's base URL, page size, feature flags |
| **session** | who is logged in; used by components *and* by route guards (Class 18) |

Services are also **easier to test than components**. A component needs a template, a DOM and
change detection. A service is a class with methods: create it, call a method, check a signal.
The solution's `todo-store.spec.ts` (section 5) never renders a single element.

---

## 2. Dependency injection (slide 4)

### Do not create what you depend on — ask for it

Suppose `TodoBoard` needs the todo store. The obvious code is:

```ts
export class TodoBoard {
  private readonly store = new TodoStore();   // don't
}
```

That has three problems. **Every component gets its own store**, so `TodoInput` adds to *its*
store and `TodoBoard` never sees it — the whole point was sharing. **`TodoBoard` now decides
how a store is built**, so if the store later needs a logger in its constructor, every `new`
in the app changes. And **you cannot replace it** with a prepared one in a test.

**Dependency injection** turns this around. A class does not create its dependencies; it says
*what* it needs, and someone else — the **injector** — decides which object to give it:

```ts
export class TodoBoard {
  protected readonly store = inject(TodoStore);   // "I need a TodoStore"
}
```

This is called **inversion of control**: the control over *creating* things moves from your
class to the framework. You have seen it before. You never write `new App()` or
`new TodoItem()` — Angular creates your components. Lecture 06 put it this way in the
[Factory pattern](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#factory):
"the dependency injection system is one big factory".

### Depend on abstractions, not concretions

The class asks for *a* `TodoStore` (or *a* `Clock`, *a* `Logger`), not for a specific way of
building one. What the injector actually returns is decided by **providers** (section 6), in
one place. In Node:

```ts
class Clock { now() { return 'real time'; } }
class FixedClock { now() { return '12:00'; } }

const injector = Injector.create({ providers: [{ provide: Clock, useClass: FixedClock }] });
console.log(injector.get(Clock).now(), injector.get(Clock) instanceof FixedClock);
```

```text
12:00 true
```

Everybody who asks for a `Clock` now gets a `FixedClock`, and none of them had to change.

### Swap in a fake for testing

In Lecture 05's [Exercise 4.7](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#47--test-without-the-network)
you tested the jokes page without the network by replacing `globalThis.fetch` with a fake that
returned prepared answers. That worked, but it replaced `fetch` for **everybody**, globally,
and you had to remember to put it back.

With DI, the replacement is just a different provider for one injector:

```ts
class Jokes {
  async random() {
    const response = await fetch('https://api.chucknorris.io/jokes/random');
    return (await response.json()).value;
  }
}

class JokeBox {
  jokes = inject(Jokes);
  async show() { return 'Joke: ' + await this.jokes.random(); }
}

const fake = { random: async () => 'a prepared joke' };
const injector = Injector.create({ providers: [JokeBox, { provide: Jokes, useValue: fake }] });
console.log(await injector.get(JokeBox).show());
```

```text
Joke: a prepared joke
```

`JokeBox` has no idea it got a fake. No network, nothing global changed. In an Angular test the
same thing is `TestBed.configureTestingModule({ providers: [{ provide: Jokes, useValue: fake }] })`.

---

## 3. Creating a service (slide 5)

### `ng generate service`

```bash
ng generate service todos/todo-store
```

With Angular CLI 22.2.7 this creates `todo-store.ts` (and a `todo-store.spec.ts`) containing
exactly:

```ts
import { Service } from '@angular/core';

@Service()
export class TodoStore {}
```

Since Angular 20 the CLI adds no `.service` suffix: `TodoStore` in `todo-store.ts`, not
`TodoStoreService`. Name the class after what it *is* (a store, a session, an API client).

### `@Service()` and `@Injectable({ providedIn: 'root' })`

A service is an ordinary class with a decorator that tells Angular's injector "you may create
this". Until Angular 21 that decorator was always:

```ts
@Injectable({ providedIn: 'root' })
export class TodoStore {}
```

`providedIn: 'root'` means "provide this in the **root injector**": the one injector that
belongs to the whole application. The root injector creates the service the first time someone
asks for it, keeps it, and hands **the same instance** to everybody after that. One instance
for the whole app — a **Singleton**, as in
[Lecture 06](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#module-and-singleton).
And if nobody ever injects it, it is never created, and the build can leave it out entirely
(this is called *tree-shaking*).

Angular 22 adds **`@Service()`**, which means the same thing and is shorter. Its options, from
the `@angular/core` 22 type definitions:

| Option | Default | Meaning |
|---|---|---|
| `autoProvided` | `true` | provided in root automatically; `false` means "only where I list it in `providers`" |
| `factory` | — | a function that creates the value, instead of `new` on the class |

In Node, `Service()` and `Injectable({ providedIn: 'root' })` applied to two classes produce
the same internal definition, with `providedIn` set to `'root'` in both.

The `CLAUDE.md` / `AGENTS.md` file that `ng new --ai-config=claude-code` generates says:

> Prefer the @Service decorator over @Injectable({providedIn: 'root'}) for new singleton
> services (Angular v22+)

(`@Service()` is a TypeScript decorator — a function that adds metadata to the class, the
[Decorator](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#decorator) idea from
Lecture 06. And a signal that templates subscribe to is the
[Observer](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#observer) pattern.)

So for new code: `@Service()`. You will still read `@Injectable({ providedIn: 'root' })` in
every tutorial and project written before mid-2026, and it still works. They are the same
thing.

### The `@Injectable()` you will also see

Older code also has a plain `@Injectable()` **without** `providedIn`. That class is *not*
available anywhere until somebody lists it in a `providers` array (section 6). The modern
spelling of the same idea is `@Service({ autoProvided: false })`. If you see an `NG0201: No
provider found` error (section 4), this is the usual cause.

---

## 4. inject() (slide 6)

### Asking for a dependency

You ask for a service with the `inject()` function, normally in a field initializer:

```ts
import { Component, inject } from '@angular/core';
import { TodoStore } from './todo-store';

export class TodoInput {
  private readonly store = inject(TodoStore);

  protected add(input: HTMLInputElement): void {
    this.store.add(input.value);
    input.value = '';
    input.focus();
  }
}
```

(`todos/todo-input.ts` in the solution.) The habits:

- **`private`** if only the class uses it, **`protected`** if the template uses it too
  (`TodoBoard` reads `store.todos()` in its template, so its field is `protected`).
- **`readonly`**: you never replace the service with another one.
- The argument is the **token**: usually the class itself. TypeScript infers the field's type
  from it, so there is nothing else to write.

### Where `inject()` works

`inject()` only works in an **injection context** — at a moment when Angular is creating
something and knows which injector to ask. Those moments are:

- **field initializers** of a component, directive, pipe or service;
- their **constructors**;
- **factory functions** that Angular calls for you: a provider's `useFactory`, a token's
  `factory`, and functional route guards and resolvers (Class 18);
- anything you run with `runInInjectionContext(injector, () => …)`.

Anywhere else — in a method, an event handler, a `setTimeout`, a `then` — it throws. Class 16
met the same rule for
[`effect()`](../../Lecture08/Materials/Class16-Signals.md#5-effect-slide-7). In Node:

```ts
class DataService {}
try { inject(DataService); } catch (e) { console.log(e.message); }

const injector = Injector.create({ providers: [DataService] });
const a = runInInjectionContext(injector, () => inject(DataService));
console.log(a === injector.get(DataService));
```

```text
NG0203: The `DataService` token injection failed. `inject()` function must be called from an injection context such as a constructor, a factory function, a field initializer, or a function used with `runInInjectionContext`. Find more at https://v22.angular.dev/errors/NG0203
true
```

The fix is always the same: inject in a field, keep the result, use the field in the method.

The other error you will meet is asking for something nobody provides. In Node,
`Injector.create({ providers: [] }).get(Missing)` throws
"NG0201: No provider found for \`Missing\`". In an app that usually means the class has no
`@Service()` and is not listed in any `providers` array.

### A functional guard: inject() in a plain function

Because `inject()` is a plain function, it also works in functions Angular calls for you. The
solution's route guard in `auth/auth.ts` is one line of logic,
`if (inject(Session).loggedIn()) return true;` — it gets the same `Session` service the
components use. How guards work is [Class 18](Class18-Routing.md).

### Constructor injection — the older style

Before Angular 14, the only way to ask for a dependency was a constructor parameter:

```ts
export class TodoBoard {
  constructor(private readonly store: TodoStore) {}
}
```

Angular reads the parameter's **type** and passes in the matching instance. This is called
**constructor injection**, and it is in most of the Angular code on the internet. Read it as
exactly the same thing as `private readonly store = inject(TodoStore)`.

For new code, use `inject()`. The generated `CLAUDE.md` says so too ("Use the inject()
function instead of constructor injection"): it also works in plain functions such as guards
and factories, and fields below it can use the service in their own initializers.

---

## 5. State in a service (slide 7)

Here is the todo state from section 1, moved into a service. This is the whole of
`todos/todo-store.ts` from the solution, minus the comments:

```ts
import { computed, Service, signal } from '@angular/core';

export interface Todo {
  readonly id: number;
  readonly text: string;
  readonly done: boolean;
}

@Service()
export class TodoStore {
  readonly #todos = signal<Todo[]>([
    { id: 1, text: 'Read the Class 17 notes', done: true },
    { id: 2, text: 'Move the todo state into a service', done: false },
    { id: 3, text: 'Add routes for the details', done: false },
  ]);

  readonly todos = this.#todos.asReadonly();
  readonly total = computed(() => this.#todos().length);
  readonly completed = computed(() => this.#todos().filter((t) => t.done).length);

  byId(id: number): Todo | undefined {
    return this.#todos().find((t) => t.id === id);
  }

  add(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.#todos.update((list) => [...list, { id: Math.max(0, ...list.map((t) => t.id)) + 1, text: trimmed, done: false }]);
  }

  toggle(id: number): void {
    this.#todos.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  rename(id: number, text: string): void {
    this.#todos.update((list) => list.map((t) => (t.id === id ? { ...t, text: text.trim() } : t)));
  }

  remove(id: number): void {
    this.#todos.update((list) => list.filter((t) => t.id !== id));
  }
}
```

Four rules are at work.

### A private writable signal

`#todos` is a **private** field (the `#` makes it private at runtime, not just in TypeScript;
[Class 11, Encapsulation](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#encapsulation)).
Only the store can call `set` or `update` on it.

### A public read-only view

`todos = this.#todos.asReadonly()` is the same signal, without `set` and `update`. Components
can read it, and the templates that read it are notified when it changes, but they cannot
write to it. The solution's test checks exactly that:

```ts
it('exposes a read-only view', () => {
  const store = TestBed.inject(TodoStore);
  expect('set' in store.todos).toBe(false);
});
```

`total` and `completed` are `computed`, so they are read-only by nature. Group 2's `maxId`
became a one-liner inside `add`; it could just as well be another `computed`.

### Methods that update it immutably

Every change goes through a method, and every method produces a **new array**, with a **new
object** for the todo that changed and the **same objects** for the todos that did not —
Lecture 06's [immutable update patterns](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda).
Compare `toggle` with the checkbox in section 1:

| Group 1's `TodoItem` | `TodoStore.toggle(id)` |
|---|---|
| `value.completed = true` changes the existing object | `{ ...t, done: !t.done }` creates a new one |
| `todo.set(value)` sets the same reference | `update` returns a new array |
| `Object.is` says "no change"; nobody hears about it | the signal changes; `completed` recomputes |
| the counter is wrong until something else happens | the counter is right immediately |

The spec's immutability test checks both halves: after `toggle(2)` the array and the second
todo are new objects (`not.toBe`), while the first todo is the very same object (`toBe`).

The `readonly` on every property of `Todo` helps as well: with it, `todo.done = true` in a
component is a **compile error**, so the section 1 bug cannot even be written.

### Components read, the service writes

Now look at the components that use it. `TodoBoard` (`todos/todo-board.ts`) shows the list and
the counters straight from the store, and sends clicks back as method calls:

```html
<ul>
  @for (todo of store.todos(); track todo.id) {
    <li uacsHighlight [class.done]="todo.done">
      <label>
        <input type="checkbox" [checked]="todo.done" (change)="store.toggle(todo.id)" />
        {{ todo.text }}
      </label>
      <a [routerLink]="['/todos', todo.id]">details</a>
      <button type="button" (click)="store.remove(todo.id)" [attr.aria-label]="'Remove ' + todo.text">✕</button>
    </li>
  } @empty {
    <li>Nothing to do.</li>
  }
</ul>
<p>{{ store.completed() }} of {{ store.total() }} done</p>
```

```ts
export class TodoBoard {
  protected readonly store = inject(TodoStore);
}
```

The checkbox is bound **one way**, `[checked]="todo.done"`, and the change is a **call**,
`store.toggle(todo.id)`. No `ngModel` writing into the object, no output, no index, and
`track todo.id`.

`TodoInput` (section 4) adds todos, and `TodoPage` (`todos/todo-pages.ts`) simply puts
`<uacs-todo-input />` and `<uacs-todo-board />` next to each other.

`TodoInput` and `TodoBoard` are **siblings**. Neither has an input or an output; the page
passes nothing between them. When you add a todo in the input, the board updates immediately,
because both injected the same `TodoStore`, and the board's template reads a signal that the
store just changed. The parent's role shrank from "owns the state and wires every child" to
"decides the layout".

This shape — private writable signal, public read-only signals, a method for every change — is
often called a **signal store**.

---

## 6. Providers and scope (slide 8)

A **provider** is an instruction to an injector: "when someone asks for *this token*, give them
*this*". The **scope** is which injector holds the provider, and therefore who shares the
instance.

### Root: one instance for the app

`@Service()` (or `providedIn: 'root'`) puts the provider in the root injector. The first test
in `todo-store.spec.ts`:

```ts
it('is one instance for the whole app', () => {
  expect(TestBed.inject(TodoStore)).toBe(TestBed.inject(TodoStore));
});
```

Every component, directive, service and guard in the app that asks for `TodoStore` gets the
same object. That is what you want for shared state, a session, a cache, an API client.

### Component providers: one instance per component

A component can have its own `providers` array. Then **that component's injector** creates a
new instance, and that component and everything inside its template get *that* instance instead
of the app-wide one. From `todos/todo-pages.ts`:

```ts
@Component({
  selector: 'uacs-todo-panel',
  imports: [TodoInput, TodoBoard],
  providers: [TodoStore],
  template: `
    <section>
      <uacs-todo-input />
      <uacs-todo-board />
    </section>
  `,
})
export class TodoPanel {}
```

`ScopedPage` (on `/scoped`) shows `<uacs-todo-panel />` twice, so there are two `TodoStore`
instances. Add a todo in the left panel and only the left panel changes. Neither panel affects the list on `/todos`, which uses the
root instance. The `TodoInput` and `TodoBoard` components are **exactly the same classes** as
on `/todos`; they still just say `inject(TodoStore)`. What changed is *which injector answers*.

Note that this works even though `TodoStore` is marked `@Service()`. `@Service()` only says
"there is a provider in root, if nobody closer has one". A component provider is closer. The
solution's spec proves it with a tiny `Probe` component that has `providers: [TodoStore]`:
two probes and `TestBed.inject(TodoStore)` give three different instances, and after adding a
todo in the first probe, the totals are `[4, 3, 3]`.

### How the injector searches

When a component calls `inject(X)`, Angular asks the **closest** injector first and walks
outwards:

1. the component's own injector (its `providers`),
2. its parent component's injector, then the grandparent's, up to the root component,
3. the application's environment injectors (`app.config.ts`, lazy routes),
4. the root injector (`@Service()`, `providedIn: 'root'`).

The **first** injector that has a provider for `X` creates (once) and returns the instance. If
none has one, you get `NG0201`. The same rule in Node, with a parent and two children:

```ts
class Logger {}
const injector = Injector.create({ providers: [Logger] });
console.log(injector.get(Logger) === injector.get(Logger));

const child = Injector.create({ providers: [Logger], parent: injector });
console.log(child.get(Logger) === injector.get(Logger));

const child2 = Injector.create({ providers: [], parent: injector });
console.log(child2.get(Logger) === injector.get(Logger));
```

```text
true
false
true
```

The child that provides `Logger` itself gets its own; the child that does not falls back to
the parent's. Each injector creates **at most one** instance of each provider. This is the rule
the "Which instance?" quiz is built on.

When to use a component provider: state that belongs to **one occurrence** of a component —
the form state of one editor, the selection inside one table, a wizard's current step. When the
component is destroyed, its instance is destroyed with it. When to use root: state that
belongs to the app.

### InjectionToken: inject values, not only classes

A class is its own token. But sometimes the thing you need is a string, a number, a function or
an interface (and an interface does not exist at runtime, so it cannot be a token). For those,
make an **`InjectionToken`**:

```ts
const API_URL = new InjectionToken<string>('API_URL');

const injector = Injector.create({ providers: [{ provide: API_URL, useValue: 'https://api.example.com' }] });
console.log(injector.get(API_URL));
console.log(String(API_URL));
```

```text
https://api.example.com
InjectionToken API_URL
```

The string `'API_URL'` is only a description for error messages; two tokens with the same
description are still different tokens. In a component it is `inject(API_URL)`, and the type is
`string` because of the `<string>`.

### The kinds of provider

| Provider | Means | Typical use |
|---|---|---|
| `TodoStore` | short for `{ provide: TodoStore, useClass: TodoStore }` | component providers |
| `{ provide: X, useClass: Y }` | when someone asks for `X`, create a `Y` | a different implementation |
| `{ provide: X, useValue: v }` | when someone asks for `X`, give exactly `v` | configuration, test fakes |
| `{ provide: X, useFactory: () => … }` | call the function (an injection context, so it may `inject`) | values that need computing |
| `{ provide: X, useExisting: Y }` | give the same instance as `Y` | an alias |

A token can also carry its own default, like `@Service()` does for a class:
`new InjectionToken<number>('PAGE_SIZE', { providedIn: 'root', factory: () => 20 })`. Then
`inject(PAGE_SIZE)` works anywhere without listing it, and a `providers` entry can still
override it.

### app.config.ts: application-wide providers

`app.config.ts` holds the providers for the whole application. The solution's:

```ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
  ],
};
```

`provideRouter(...)` and `provideBrowserGlobalErrorListeners()` are **functions that return
providers**. Most Angular features are switched on this way (`provideHttpClient()` is the next
one you will meet). Your own app-wide values go here too, e.g.
`{ provide: API_URL, useValue: 'https://api.example.com' }`.

You do **not** need to list `@Service()` classes here. They provide themselves.

---

## 7. Directives (slide 9)

A **directive** is a class that Angular attaches to an element, to change how the element
behaves or looks. A component is really a directive **with a template**; a directive has no
template of its own and works on an element that already exists.

### Attribute directives

An **attribute directive** is used like an attribute: `<li uacsHighlight>`,
`<input uacsAutoFocus />`. It can:

- **listen** to the element's events (`mouseenter`, `focus`, `keydown`);
- **bind** the element's properties, attributes, classes and styles;
- **inject** things: the element itself, services, the component it sits on.

Because the directive is a separate class, the same behaviour can be put on any element in any
template, without touching the components.

### Host bindings and listeners

The element a directive sits on is its **host**. You bind to it with the `host` object in the
decorator — the same syntax as in a template, but written as keys and values:

```ts
@Directive({
  selector: '[uacsHighlight]',
  host: {
    '(mouseenter)': 'hovered.set(true)',             // like (mouseenter)="..." on the element
    '(mouseleave)': 'hovered.set(false)',
    '[style.backgroundColor]': 'hovered() ? color() : null',   // like [style.backgroundColor]="..."
  },
})
```

Components have a `host` object too. Older code does the same with `@HostBinding('style.color')`
and `@HostListener('mouseenter')` on class members. The generated `CLAUDE.md` is explicit: "Do NOT use the @HostBinding and @HostListener
decorators. Put host bindings inside the host object". They still work; they are the older
style, like constructor injection.

### Structural directives

A **structural directive** adds or removes elements: the old `*ngIf`, `*ngFor` and
`*ngSwitch`. The `*` was shorthand for wrapping the element in an `<ng-template>` that the
directive decided whether (and how many times) to stamp out. Since Angular 17 the built-in
**control flow** — `@if`, `@for`, `@switch`
([Class 15, section 2](../../Lecture08/Materials/Class15-ComponentsTemplates.md#2-control-flow-slide-4))
— does that job, better and without imports. You will read `*ngIf` in old code; you will
rarely write a structural directive yourself.

### Built in: `[class]` and `[style]` instead of `ngClass` and `ngStyle`

`NgClass` and `NgStyle` are built-in attribute directives from `@angular/common`. Plain
bindings now do the same job:

| Old | Now |
|---|---|
| `[ngClass]="{ done: todo.done, urgent: todo.urgent }"` | `[class.done]="todo.done" [class.urgent]="todo.urgent"` |
| `[ngClass]="classes"` | `[class]="classes"` (a string, an array, or an object) |
| `[ngStyle]="{ 'font-size.px': size }"` | `[style.font-size.px]="size"` |
| `[ngStyle]="styles"` | `[style]="styles"` |

`TodoBoard` uses `[class.done]="todo.done"`. `[(ngModel)]`, from section 1, is also a
directive — `NgModel` from `FormsModule` — which is why the component had to import
`FormsModule` to use it.

---

## 8. A custom directive (slide 10)

### `@Directive` with a selector

```bash
ng generate directive shared/highlight
```

generates a class with `@Directive({ selector: '[uacsHighlight]' })`. The selector is a **CSS
selector**: `[uacsHighlight]` means "any element that has an attribute called `uacsHighlight`".
The `uacs` prefix comes from `ng new --prefix=uacs`; a prefix keeps your directives from
colliding with real HTML attributes and with other libraries. Like a component, a directive is
used by adding it to the `imports` of the component whose template uses it
(`imports: [RouterLink, Highlight]` in `TodoBoard`).

### The highlight directive, and its trap

The solution's `shared/highlight.ts`:

```ts
import { computed, Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[uacsHighlight]',
  host: {
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '[style.backgroundColor]': 'hovered() ? color() : null',
  },
})
export class Highlight {
  readonly requested = input('', { alias: 'uacsHighlight' });
  protected readonly color = computed(() => this.requested() || '#fff3c4');
  protected readonly hovered = signal(false);
}
```

Usage: `<li uacsHighlight>` for the default colour, `<li uacsHighlight="lightblue">` for
another one. Directives have **inputs, like a component**. Aliasing the input to the
selector's name lets the attribute itself carry the value.

The first version of this directive was the obvious one:

```ts
readonly color = input('#fff3c4', { alias: 'uacsHighlight' });   // looks right; is not
```

It showed **no colour at all** on `<li uacsHighlight>`. The reason is HTML: an attribute
written without a value *has* a value — the empty string. So `<li uacsHighlight>` binds `''` to
the input, which **replaces** the default `'#fff3c4'`, and `background-color: ''` means "no
background". The default of an input is only used when the attribute is not there at all — and
if it is not there, the directive is not there either, because the selector did not match.

The fix is to accept whatever comes in and apply the default afterwards, in a `computed`:
`requested() || '#fff3c4'`. Remember this one: for an input aliased to its directive's
selector, the default value is never used.

### `inject(ElementRef)` for the host element

Some behaviour cannot be expressed as a binding — you need to call a method on the DOM element
itself. `inject(ElementRef)` gives you the host element (`.nativeElement`). The solution's
`shared/auto-focus.ts`:

```ts
import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

@Directive({ selector: '[uacsAutoFocus]' })
export class AutoFocus {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => element.nativeElement.focus());
  }
}
```

It is used in `TodoInput`: `<input #text uacsAutoFocus required />`, so the cursor is in the
box as soon as the page opens.

- `inject(ElementRef)` is DI again: the "service" here is the element, provided by the
  element's own injector. It works in the constructor because that is an injection context.
- `afterNextRender` waits until Angular has actually put the element into the page. When the
  constructor runs, the element exists but may not be in the document yet, and focusing it
  does nothing.
- Prefer bindings (the `host` object) whenever they can do the job, and use `nativeElement`
  only for things bindings cannot do: `focus()`, `scrollIntoView()`, measuring sizes. Going
  around Angular to change classes or text by hand means Angular no longer knows about them.

### More examples

| Directive | How it works |
|---|---|
| **auto-focus** | `inject(ElementRef)` + `afterNextRender(() => el.focus())` |
| **highlight** | `host` listeners on `mouseenter`/`mouseleave`, a `host` style binding |
| **click-outside** | `host: { '(document:click)': 'onClick($event)' }`; if the click target is not inside `nativeElement`, emit an output — used to close menus and dropdowns |

A directive can also `inject` a service, exactly like a component, and read its signals in
`host` bindings — the two halves of this class meet there.

---

## 9. Common mistakes

1. **Mutating an object and setting the same reference back.** `value.completed = true;
   todo.set(value)` changes the data but not the signal: `Object.is` sees the same object, a
   `model` does not emit, and computed values keep their old result. Create a new object:
   `{ ...t, done: !t.done }`. Mark interface properties `readonly` so the compiler catches it.
2. **Two-way binding into an object you do not own.** `[(ngModel)]="value.completed"` writes
   into an object that belongs to somebody else's array. Bind one way and call a method:
   `[checked]="todo.done" (change)="store.toggle(todo.id)"`.
3. **`new` on a service.** `new TodoStore()` gives that component a private copy that nobody
   else sees. Use `inject(TodoStore)`.
4. **Calling `inject()` in a method or a callback.** `NG0203`. Inject in a field initializer
   and use the field.
5. **Exposing the writable signal.** `todos = signal([])` as a public field lets any component
   call `store.todos.set(...)`, and then you cannot tell who changed what. Keep it `#private`,
   expose `asReadonly()` and `computed`, and change it only through methods.
6. **Putting a root service in a component's `providers` by accident.** `providers: [TodoStore]`
   on a component does not "register" the service — it creates a **second, separate**
   instance for that component. If two parts of the page show different data, look for this.
7. **Forgetting to provide a non-root service.** `@Injectable()` without `providedIn` (or
   `@Service({ autoProvided: false })`) gives `NG0201: No provider found` until you list it in
   some `providers` array.
8. **`track $index` on a list that changes.** Track an id: `track todo.id`.
9. **Giving an aliased directive input a default.** `input('#fff3c4', { alias: 'uacsHighlight' })`
   receives `''` from `<li uacsHighlight>`, and the default is never used. Default in a
   `computed` instead.
10. **Old styles in new code.** `nativeElement.style.color = …` when a `host` binding would
    do; `@HostBinding` / `@HostListener`; constructor injection. They work, but use the `host`
    object and `inject()`.

---

## 10. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Service** | a class that holds shared state or logic, created by Angular's injector | `TodoStore`, `Session` |
| **Dependency injection (DI)** | a class asks for its dependencies instead of creating them | section 2 |
| **Inversion of control** | the framework, not your class, decides what gets created and when | you never `new` a component |
| **Injector** | the object that creates instances and hands them out | `Injector.create`, `TestBed.inject` |
| **Root injector** | the injector for the whole application | `@Service()`, `providedIn: 'root'` |
| **`@Service()`** | Angular 22's decorator for an auto-provided (root) service | `ng generate service` |
| **`@Injectable({ providedIn: 'root' })`** | the same thing, the pre-v22 spelling | most existing code |
| **Singleton** | exactly one instance, shared by everyone | Lecture 06; a root service |
| **`inject()`** | ask the current injector for a dependency | `inject(TodoStore)` |
| **Injection context** | field initializers, constructors and factory functions Angular calls | `NG0203` outside it |
| **Constructor injection** | the older style: dependencies as constructor parameters | `constructor(private store: TodoStore)` |
| **`InjectionToken`** | a token for a value that is not a class | `API_URL`, `PAGE_SIZE` |
| **Provider** | an instruction: for this token, give this | `useClass`, `useValue`, `useFactory` |
| **Scope** | which injector holds a provider, and so who shares the instance | root vs component |
| **Component provider** | `providers: [...]` on a component: one instance per component | `TodoPanel` |
| **`asReadonly()`** | a view of a signal without `set` / `update` | `store.todos` |
| **Signal store** | a service with private writable signals, public read-only ones, and methods | `TodoStore` |
| **Directive** | a class that adds behaviour or appearance to an existing element | `Highlight`, `AutoFocus` |
| **Attribute directive** | a directive used like an attribute | `<li uacsHighlight>` |
| **Structural directive** | a directive that adds or removes elements | old `*ngIf`, `*ngFor` |
| **`host` object** | bindings and listeners on the host, in the decorator | `'(mouseenter)'`, `'[style.backgroundColor]'` |
| **`ElementRef`** | a wrapper around the host DOM element | `inject(ElementRef).nativeElement` |
| **Mutation** | changing an existing object instead of making a new one | Group 1's checkbox |

---

## Further reading

- **Angular: Dependency injection overview** — <https://angular.dev/guide/di>
- **Angular: Creating and using services** —
  <https://angular.dev/guide/di/creating-and-using-services>
- **Angular: Defining dependency providers** —
  <https://angular.dev/guide/di/defining-dependency-providers>
- **Angular: Hierarchical injectors** — the search order from section 6, in full —
  <https://angular.dev/guide/di/hierarchical-dependency-injection>
- **Angular: Attribute directives** — <https://angular.dev/guide/directives/attribute-directives>
- **Class 16 — Signals**: `Object.is`, `asReadonly`, and the mutation mistake —
  [Class16-Signals.md](../../Lecture08/Materials/Class16-Signals.md)
- **Class 15 — Components and Templates**: inputs, outputs, `model`, `track` —
  [Class15-ComponentsTemplates.md](../../Lecture08/Materials/Class15-ComponentsTemplates.md)
- **Class 11 — Object-Oriented JavaScript**: Singleton, Factory, Observer and Decorator —
  [Class11-ObjectOrientedJavaScript.md](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#7-design-patterns-slide-8)
- **Class 12 — Functional JavaScript**: immutable updates —
  [Class12-FunctionalJavaScript.md](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#6-immutability-agenda)
- **Exercises 05**: testing with a fake `fetch` —
  [Exercises05-Tasks.md](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#47--test-without-the-network)
- **Class 18 — Routing**: where `inject()` meets guards — [Class18-Routing.md](Class18-Routing.md)
- **The quiz** — "Which instance?" in [Quiz/index.html](Quiz/index.html)

---

*Internet Programming · UACS · Lecture 09*
