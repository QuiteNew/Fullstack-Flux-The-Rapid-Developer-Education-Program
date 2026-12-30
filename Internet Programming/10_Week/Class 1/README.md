# Class 19 — Understanding Observables

Companion notes for `Class19-Observables.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

Lecture 05 gave you three ways to deal with something that has not happened yet:
[callbacks, promises and `async`/`await`](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md).
All three are good at **one** answer that arrives **later**. But much of what a web page deals
with is not one answer: clicks, keystrokes, timer ticks, messages — a **sequence of values over
time**. This class is about the tool for that, the **observable**, and about **RxJS**, the
library Angular uses for it. You have already met observables in passing: Angular's `HttpClient`
returns one ([Class 13](../../Lecture07/Materials/Class13-ModernAngular.md#7-components-slide-9)),
and the router can give you route parameters as one
([Class 18](../../Lecture09/Materials/Class18-Routing.md#4-route-parameters-slide-6)). Today we
look at observables on their own, in plain TypeScript; [Class 20](Class20-AngularObservables.md)
puts them into Angular.

Very little here is completely new. An observable is Lecture 06's
[**Observer** pattern](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#observer)
with a few rules added. Its operators are **pure functions** chained with **`pipe`**, from
[Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#7-functional-techniques-agenda).
And the hardest problem in this class, "only the latest search counts", is one you already
solved by hand with an `AbortController` in Lecture 05.

Every example that prints something was run in Node 26 with **RxJS 7.8.2**, and the output shown
is the real output. Node 26 runs `.ts` files directly, so each example is a file you can run
with `node example.ts` in a folder where `rxjs` is installed (an Angular 22 project already has
it). Examples that depend on time use small real delays, or RxJS's **`TestScheduler`**, which
runs time on a virtual clock (section 5). The [`Demos/`](Demos) folder has more examples of the
same kind, as small Node scripts. The first three [exercises](../Exercises/Exercises10-Tasks.md)
are Node exercises: RxJS basics, the Lecture 06 report rewritten as an observable pipeline, and
the four mapping operators of section 6 compared on the same timed input. To test yourself, the
quiz **"What does it emit?"** in [`Quiz/index.html`](Quiz/index.html) shows short pipelines and
asks what comes out, and when.

**Contents**

1. [Asynchronous code, revisited](#1-asynchronous-code-revisited-slide-3)
2. [What is an observable?](#2-what-is-an-observable-slide-4)
3. [Observables vs promises](#3-observables-vs-promises-slide-5)
4. [Creating and subscribing](#4-creating-and-subscribing-slide-6)
5. [Operators](#5-operators-slide-7)
6. [Higher-order mapping](#6-higher-order-mapping-slide-8)
7. [Combining streams](#7-combining-streams-slide-9)
8. [Hot, cold and subjects](#8-hot-cold-and-subjects-slide-10)
9. [Errors and completion](#9-errors-and-completion-slide-11)
10. [Observables beyond RxJS](#10-observables-beyond-rxjs-slide-12)
11. [Common mistakes](#11-common-mistakes)
12. [Vocabulary](#12-vocabulary)

---

## 1. Asynchronous code, revisited (slide 3)

### What we have so far

| Tool | Values | Good at | Weak at |
|---|---|---|---|
| **Callbacks** ([Class 09, section 5](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#5-callbacks-slide-7)) | any number | events: `addEventListener`, `setInterval` | no structure: nesting, errors by hand, nothing combines |
| **Promises** ([Class 09, section 6](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#6-promises-slide-8)) | exactly one | "do this, then that" | start at once, cannot be cancelled, only one value |
| **`async` / `await`** | exactly one | reads like normal code | promises underneath, with the same limits |

Promises fixed callbacks for **one** result: a request, a file, a delay. They are the wrong
shape for things that happen **again and again**: a button is clicked many times, a search box
produces a value per keystroke, a WebSocket delivers messages as long as it is open, a timer
ticks forever. For those we went back to callbacks. That works, but every callback API has its
own way to stop (`removeEventListener`, `clearInterval`, `socket.close()`), and nothing
**combines**: "wait until the user stops typing, then search, and forget the old search if a
new one starts" becomes a page of flags and timers.

### The search box, again

Remember [Exercise 6.7](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#67--only-the-latest-search-counts)
of Exercises 05: search for "Skopje", then immediately for "Bitola". If Skopje's answer arrives
last, the page shows the wrong city. The fix, from
[Class 10, section 7](../../Lecture05/Materials/Class10-WebapiFetch.md#abortcontroller-cancelling-on-purpose),
was to keep one `AbortController` in an outer variable, abort it on every new search, and ignore
the `AbortError`. It works, and it is fifteen lines of careful code. Add "wait 300 ms after the
last keystroke" and "do not search for the same text twice", and it doubles.

With observables, the same thing is:

```ts
searchBox$.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap((term) => search(term)),
)
```

One line per requirement. By the end of section 6 you will know what each line does, and why
`switchMap` *is* the `AbortController` code you wrote.

---

## 2. What is an observable? (slide 4)

### A stream of values over time

An **observable** is a source of values that arrive over time: zero, one or many, and then
maybe an end. You **subscribe** to it with an **observer**, an object with up to three
callbacks:

| Callback | Called when | How many times |
|---|---|---|
| `next(value)` | a value arrives | zero or more |
| `error(err)` | the stream fails | at most once, and then it is over |
| `complete()` | the stream finishes normally | at most once, and then it is over |

After `error` or `complete`, nothing more is delivered. This is the **observable contract**.
By convention, a variable holding an observable ends in `$` (`clicks$`, `results$`), so you
can tell the stream from the values it produces.

### An observable is a function that takes an observer

Underneath there is no magic. An observable is a function that you hand an observer to; the
function decides when to call `next`, `error` and `complete`. RxJS wraps that function in the
class `Observable`, and you can write one by hand:

```ts
import { Observable } from 'rxjs';

const numbers$ = new Observable<number>((subscriber) => {
  console.log('producer: started');
  subscriber.next(1);
  subscriber.next(2);
  const id = setTimeout(() => {
    subscriber.next(3);
    subscriber.complete();
  }, 100);
  return () => {
    clearTimeout(id);
    console.log('producer: teardown');
  };
});

console.log('before subscribe');
numbers$.subscribe({
  next: (value) => console.log('next', value),
  error: (err) => console.log('error', err),
  complete: () => console.log('complete'),
});
console.log('after subscribe');
```

```text
before subscribe
producer: started
next 1
next 2
after subscribe
next 3
complete
producer: teardown
```

1. **Nothing happens until `subscribe`.** Creating an observable only *describes* the work.
2. **Observables are not automatically asynchronous.** `1` and `2` were delivered *inside* the
   `subscribe` call, before "after subscribe". Only `3` waited for the timer. The producer
   decides when, now or later.
3. **The function returns a teardown function**, the "stop" button: clear the timer, remove the
   listener, abort the request. RxJS calls it when the stream completes, errors, or when the
   subscriber unsubscribes (section 4).
4. The parameter is a `subscriber`, not your observer: RxJS wraps your observer in a
   `Subscriber` that enforces the contract (it ignores `next` after `complete`; section 9).

### Push: the producer decides when

With an array or an iterator you **pull**: you ask for the next value when you want it. With an
observable the producer **pushes**: it calls you when it has something. A function call pulls
one value and an iterator pulls many; a promise pushes one value and an observable pushes many.

### The Observer pattern, made composable

In [Class 11](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#observer) you wrote
a tiny `createNotifier` with `subscribe` and `emit`, and the notes said that RxJS observables
are Observer "everywhere" in Angular. RxJS adds four things to the plain pattern:

- a **contract**: values, then at most one `error` or `complete`;
- **teardown**: every subscription can be stopped, and stopping cleans up;
- **laziness**: no work until somebody subscribes;
- **operators**: functions that take an observable and return a new one, so `filter`, `map`,
  "debounce" and "cancel the previous one" are written once and work on *any* stream.

The last one is the big one. `addEventListener` gives you events. RxJS gives you events you can
transform and combine like arrays.

---

## 3. Observables vs promises (slide 5)

### One value vs zero, one or many

A promise settles **once**. An observable can emit any number of values. An HTTP request has one
answer, so both would fit, and Angular's `HttpClient` could have returned either. It returns an
observable, for the reasons below.

### Starts immediately vs starts on subscribe

[Class 09](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#the-promise-constructor)
showed that a promise's executor runs **immediately**, inside `new Promise`. A promise is
**eager**: the work starts whether or not anybody calls `then`. An observable is **lazy**: its
function runs on `subscribe`, and runs **again** for every subscriber.

```ts
import { Observable } from 'rxjs';

const promise = new Promise<number>((resolve) => {
  console.log('promise: executor runs');
  resolve(Math.random());
});

const observable$ = new Observable<number>((subscriber) => {
  console.log('observable: body runs');
  subscriber.next(Math.random());
  subscriber.complete();
});

console.log('--- nothing subscribed yet');
promise.then((v) => console.log('then #1', v.toFixed(3)));
promise.then((v) => console.log('then #2', v.toFixed(3)));
observable$.subscribe((v) => console.log('subscriber #1', v.toFixed(3)));
observable$.subscribe((v) => console.log('subscriber #2', v.toFixed(3)));
console.log('--- end of script');
```

```text
promise: executor runs
--- nothing subscribed yet
observable: body runs
subscriber #1 0.156
observable: body runs
subscriber #2 0.308
--- end of script
then #1 0.777
then #2 0.777
```

(Your random numbers will differ; the pattern will not.) The promise's executor ran **before
anybody asked**, once, and both `then`s got the **same** number, later. The observable's body
ran **twice**, once per `subscribe`, and each subscriber got its **own** number, at once.

This matters for HTTP. `fetch(url)` sends the request on that line. Angular's `http.get(url)`
sends **nothing** until somebody subscribes, and **two subscribers mean two requests**
(section 8 shows how to share one).

### Not cancellable vs unsubscribe

Nobody can stop a promise's work from outside. To cancel a `fetch` you had to create an
`AbortController` *before* the request and pass its signal in. An observable's subscription has
`unsubscribe()`, which runs the teardown, and the teardown can abort whatever is running. Wrap
`fetch` in `new Observable(...)`, create the `AbortController` inside it, and return
`() => controller.abort()` as the teardown: the controller is still there, but it lives
**inside** the observable, one per subscription, and the caller only has to know
`unsubscribe()`. RxJS ships this idea as `fromFetch` in `'rxjs/fetch'`, and Angular's
`HttpClient` does the same for its requests.

### One shared result vs one run per subscription

| | Promise | Observable |
|---|---|---|
| values | exactly one | zero, one or many |
| starts | on creation (eager) | on `subscribe` (lazy) |
| cancel | not from outside | `unsubscribe()` |
| several consumers | share one result | each subscription is its own run, unless shared |
| delivery | always asynchronous | synchronous or asynchronous, as the producer decides |
| combining | `Promise.all`, `race`, … | dozens of operators |

### Converting between them

- **Promise → observable:** `from(promise)` emits the promise's value and completes.
- **Observable → promise:** `firstValueFrom(obs$)` resolves with the first value (and then
  unsubscribes); `lastValueFrom(obs$)` resolves with the last value when the stream completes.

```ts
import { EMPTY, firstValueFrom, interval, lastValueFrom, of } from 'rxjs';

const first = await firstValueFrom(interval(50));
console.log('first:', first);

const last = await lastValueFrom(of(1, 2, 3));
console.log('last:', last);

try {
  await lastValueFrom(EMPTY);
} catch (e) {
  console.log((e as Error).name + ':', (e as Error).message);
}
console.log('fallback:', await firstValueFrom(EMPTY, { defaultValue: 'nothing' }));
```

```text
first: 0
last: 3
EmptyError: no elements in sequence
fallback: nothing
```

`lastValueFrom(interval(50))` would wait forever, because `interval` never completes. A stream
that completes without any value (`EMPTY` is exactly that) rejects with `EmptyError`, unless you
give a `defaultValue`. Old code uses `obs$.toPromise()`; it is **deprecated** (RxJS's own types
say it is "replaced with firstValueFrom and lastValueFrom" and will be removed in v8).

---

## 4. Creating and subscribing (slide 6)

### `new Observable(subscriber => …)`

You saw it in section 2. You will write it rarely, mostly to wrap a callback API, like
"promisifying" in Class 09 but for many values. For the common cases there are **creation
functions**.

### `of`, `from`, `interval`, `timer`, `fromEvent`

| Function | Emits | Completes? |
|---|---|---|
| `of(a, b, c)` | its arguments, synchronously | yes, right after |
| `from(array)` | each element, synchronously | yes |
| `from(promise)` | the promise's value, later | yes (errors if it rejects) |
| `interval(ms)` | `0, 1, 2, …` every `ms` | never |
| `timer(ms)` | `0`, once, after `ms` | yes |
| `timer(ms, every)` | `0` after `ms`, then `1, 2, …` every `every` | never |
| `fromEvent(target, 'click')` | the events | never |
| `EMPTY` | nothing | yes, at once |
| `throwError(() => err)` | nothing | errors at once |

```ts
import { from, interval, of, take } from 'rxjs';

const log = (name: string) => ({
  next: (v: unknown) => console.log(`${name}: ${v}`),
  complete: () => console.log(`${name}: complete`),
});

of(10, 20).subscribe(log('of'));
from(Promise.resolve('ok')).subscribe(log('from(promise)'));
interval(30).pipe(take(2)).subscribe(log('interval'));
console.log('end of script');
```

```text
of: 10
of: 20
of: complete
end of script
from(promise): ok
from(promise): complete
interval: 0
interval: 1
interval: complete
```

`of` finished before "end of script": it is synchronous. `from(promise)` came after, because
promise reactions always wait. `interval` would run forever; `take(2)` (section 5) stops it.

`fromEvent` works with anything that has `addEventListener`. Node has `EventTarget` too, so a
plain one can stand in for a button:

```ts
import { fromEvent } from 'rxjs';

const button = new EventTarget();          // stands in for a DOM button
const clicks$ = fromEvent(button, 'click');

button.dispatchEvent(new Event('click'));  // nobody subscribed yet: lost
const sub = clicks$.subscribe((e) => console.log('clicked:', e.type));
button.dispatchEvent(new Event('click'));
button.dispatchEvent(new Event('click'));
sub.unsubscribe();                         // removes the listener
button.dispatchEvent(new Event('click'));  // nobody hears it
```

```text
clicked: click
clicked: click
```

`fromEvent` calls `addEventListener` when you subscribe, and its teardown calls
`removeEventListener` when you unsubscribe.

### `subscribe({ next, error, complete })`

`subscribe` takes an **observer object** with any of the three callbacks, or a single function,
which is then `next`. An old form with three separate functions, `subscribe(next, error,
complete)`, is deprecated in RxJS 7; use the object.

If a stream errors and nobody handles it — no `error` callback and no `catchError` (section 9) —
RxJS rethrows the error asynchronously, and in Node the process crashes, like an unhandled
promise rejection.

### A Subscription: call `unsubscribe()`

`subscribe` returns a **`Subscription`**. Its `unsubscribe()` stops the delivery **and** runs the
teardown: the `clearTimeout` in section 2, the `removeEventListener` above, the `abort()` in
section 3. Now see what happens when nobody calls it. The "component" that wanted these ticks
is gone after 250 ms:

```ts
import { interval } from 'rxjs';

interval(100).subscribe((n) => console.log('tick', n));
setTimeout(() => console.log('-- the component is gone; nobody unsubscribed'), 250);
// Node would print ticks forever: stop the demo after half a second
setTimeout(() => process.exit(0), 480);
```

```text
tick 0
tick 1
-- the component is gone; nobody unsubscribed
tick 2
tick 3
```

The timer keeps running for as long as the page is open. In an app the callback usually touches
the component (sets a signal, writes to the page), so the component cannot be garbage-collected
either. Open and close that page ten times and ten timers are running. That is a **memory
leak**, and it is the most common RxJS bug.

The rule: **every subscription to a stream that does not complete by itself must be ended.**
From best to worst:

1. Do not subscribe yourself; let the framework do it. In Angular that is the `async` pipe or
   `toSignal` ([Class 20](Class20-AngularObservables.md)), which unsubscribe for you.
2. End the stream with an operator — `take(n)`, `takeUntil(stop$)`, `first()` (section 5).
3. Keep the `Subscription` and call `unsubscribe()` when you are done.

Streams that complete by themselves (`of`, `timer(ms)`, an HTTP request) clean up when they
complete; unsubscribing from them is harmless but not required.

---

## 5. Operators (slide 7)

### Pure functions you chain with `pipe()`

An **operator** is a function that takes an observable and returns a **new** observable. The
source is not changed, just as an array's `map` does not change the array. You chain operators
with `.pipe(...)`, which runs them left to right — the **pipe** from
[Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#composition--chains-are-composition).
The "*In Angular*" box in
[Class 12, section 4](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#4-higher-order-functions-slide-6)
already said it: RxJS's `filter` and `map` *return* functions, which `pipe` runs in order.

```ts
import { filter, map, of, scan, tap } from 'rxjs';

of(1, 2, 3, 4, 5, 6)
  .pipe(
    tap((n) => console.log('in:', n)),
    filter((n) => n % 2 === 0),
    map((n) => n * 10),
    scan((total, n) => total + n, 0),
  )
  .subscribe((total) => console.log('  running total:', total));
```

```text
in: 1
in: 2
  running total: 20
in: 3
in: 4
  running total: 60
in: 5
in: 6
  running total: 120
```

Look at the order. An array chain runs `filter` over **all** elements, then `map` over all the
survivors. A pipeline sends **each value all the way through** before the next one arrives,
because the next one may not exist yet.

Because operators are just functions, the standalone `pipe` function combines several into a
new, reusable operator: `const evenTimesTen = pipe(filter(isEven), map(timesTen))` is itself a
function, and `of(1, 2, 3, 4).pipe(evenTimesTen)` emits `20` and `40`.

The functions you give to `map`, `filter` and `scan` should be **pure**
([Class 12, section 5](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#5-pure-functions-slide-7)).
Side effects (logging, setting a signal, saving) belong in `tap` or in `subscribe`. `tap` passes
each value through unchanged and gives you a place to look at it, which makes it the best
debugging tool in RxJS.

Import everything from `'rxjs'`. Old code imports operators from `'rxjs/operators'`; since RxJS
7.2 that is not needed.

[Exercise 2](../Exercises/Exercises10-Tasks.md) takes the report from Lecture 06's
[Demo 3](../../Lecture06/Materials/Demos/03-loop-to-pipeline.ts) (`filter(isAlive)`,
`filter(hasAtLeast(2))`, a sort, a `map`) and rebuilds it as an observable pipeline. The small
pure functions stay exactly the same; only what they are chained on changes.

### The everyday operators

| Operator | Does | Array cousin |
|---|---|---|
| `map(fn)` | transforms each value | `map` |
| `filter(pred)` | lets through only the values that pass | `filter` |
| `tap(fn)` | runs a side effect, passes the value on unchanged | — |
| `scan(fn, seed)` | like `reduce`, but emits the running result every time | `reduce` |
| `take(n)` | the first `n` values, then completes | `slice(0, n)` |
| `takeUntil(other$)` | values until `other$` emits, then completes | — |
| `first(pred?)` | the first (matching) value, then completes | `find` |
| `startWith(v)` | emits `v` first | `[v, ...array]` |
| `debounceTime(ms)` | waits until the source is quiet for `ms`, then emits the last value | — |
| `distinctUntilChanged()` | drops a value equal to the **previous** one | — |

**`scan` is reduce over time.** An array's `reduce` has all the elements and gives one answer at
the end. A stream may never end, so `scan` gives the answer **so far**, after every value. A
click counter is `clicks$.pipe(scan((count) => count + 1, 0))`; a cart is a stream of "add" and
"remove" actions `scan`ned into the current list.

### `take`, `takeUntil` and `finalize`

```ts
import { finalize, interval, take, takeUntil, timer } from 'rxjs';

interval(100)
  .pipe(take(3), finalize(() => console.log('take: finalize')))
  .subscribe({ next: (n) => console.log('take:', n), complete: () => console.log('take: complete') });

setTimeout(() => {
  const stop$ = timer(250);
  interval(100)
    .pipe(takeUntil(stop$), finalize(() => console.log('takeUntil: finalize')))
    .subscribe({ next: (n) => console.log('takeUntil:', n), complete: () => console.log('takeUntil: complete') });
}, 400);

setTimeout(() => {
  const sub = interval(100)
    .pipe(finalize(() => console.log('unsubscribe: finalize')))
    .subscribe((n) => console.log('unsubscribe:', n));
  setTimeout(() => sub.unsubscribe(), 250);
}, 800);
```

```text
take: 0
take: 1
take: 2
take: complete
take: finalize
takeUntil: 0
takeUntil: 1
takeUntil: complete
takeUntil: finalize
unsubscribe: 0
unsubscribe: 1
unsubscribe: finalize
```

- `take(3)` completes after three values.
- `takeUntil(stop$)` completes when `stop$` emits. In Angular, `stop$` is usually "the component
  was destroyed"; Class 20 has a ready-made operator for that.
- `finalize` runs in **all three** cases, including a plain `unsubscribe()`, where `complete` is
  **not** called. Unsubscribing is not completing; the subscriber just stops listening.

Put `take` and `takeUntil` **at the end** of the pipe. An operator only controls what is above
it: a `takeUntil` placed before a `switchMap` stops new values, but not the inner request that is
already running.

### Marble diagrams

Timing operators are hard to describe in words, so the RxJS documentation draws them as **marble
diagrams**: a line is time, flowing left to right, and each value is a marble on it. The
`TestScheduler` takes the same drawings written as strings:

| Symbol | Means |
|---|---|
| `-` | one frame passes (1 ms in `TestScheduler.run`) |
| `a`, `B`, `1` | a value is emitted (this also takes one frame) |
| `\|` | complete |
| `#` | error |
| `(ab)` | `a` and `b` in the same frame |
| `100ms` | 100 ms pass (written with spaces around it) |
| `^` | the moment of subscription (for hot observables) |

So `'a 99ms b 99ms (c|)'` means "`a` at 0, `b` at 100, `c` and complete at 200". (`a` takes
frame 0, so `b` lands at 1 + 99 = 100.) Spaces only help readability.

**`TestScheduler`** from `'rxjs/testing'` runs your code on a virtual clock. Inside
`scheduler.run(...)`, `debounceTime`, `timer` and friends use fake time, so a test covering ten
seconds finishes instantly and gives the same result every time. `cold(marbles)` creates an
input, and `expectObservable(obs$).toBe(marbles)` checks the output.

### `debounceTime` and `distinctUntilChanged`: a search box

The user types "ohr", stops, types "i", deletes it, stops, and finally types "i" again:

```ts
import { debounceTime, distinctUntilChanged, tap } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import assert from 'node:assert';

const scheduler = new TestScheduler((actual, expected) => assert.deepStrictEqual(actual, expected));
const at = (text: string) => console.log(`${scheduler.now()} ms: ${text}`);

scheduler.run(({ cold, expectObservable }) => {
  // what is in the search box, and when
  const typed$ = cold('a 99ms b 99ms c 499ms d 99ms e 699ms f', {
    a: 'o', b: 'oh', c: 'ohr', d: 'ohri', e: 'ohr', f: 'ohri',
  });

  const terms$ = typed$.pipe(
    debounceTime(300),
    tap((term) => at(`quiet for 300 ms: "${term}"`)),
    distinctUntilChanged(),
    tap((term) => at(`SEARCH "${term}"`)),
  );

  expectObservable(terms$).toBe('500ms x 1299ms y', { x: 'ohr', y: 'ohri' });
});
console.log('marble check passed');
```

```text
500 ms: quiet for 300 ms: "ohr"
500 ms: SEARCH "ohr"
1100 ms: quiet for 300 ms: "ohr"
1800 ms: quiet for 300 ms: "ohri"
1800 ms: SEARCH "ohri"
marble check passed
```

The input changes at 0, 100, 200, 700, 800 and 1500 ms.

- **`debounceTime(300)`** restarts a 300 ms timer on every value and emits only when the timer
  runs out. "o" and "oh" are replaced before the user pauses, so the first value out is "ohr",
  at 200 + 300 = 500 ms. "ohri" at 700 is replaced by "ohr" at 800, so at 1100 the value is
  "ohr" again.
- **`distinctUntilChanged()`** drops a value equal to the **last one it let through**. "ohr" at
  1100 equals the last search, so no second request for the same text. It compares with `===`;
  for objects, pass your own comparison function.

Six changes in the box, two searches.

---

## 6. Higher-order mapping (slide 8)

### Each value starts another observable

Each search **term** must start a **request**, and a request is itself an observable. With
`map`:

```ts
terms$.pipe(map((term) => search(term)))   // Observable<Observable<string[]>>
```

you get an observable **of observables**. Nobody subscribes to the inner ones, so no request is
ever sent. (It is the same mistake as an array `map` with an `async` function, which gives an
array of promises.) You need an operator that subscribes to each **inner** observable and passes
its values on: a **higher-order mapping operator**. There are four, and they differ in one thing
only — **what to do when a new value arrives while the previous inner observable is still
running**:

| Operator | A new value arrives while busy… |
|---|---|
| `mergeMap` | start another one; run them all at the same time |
| `concatMap` | queue it; start it when the current one finishes |
| `switchMap` | **cancel** the current one and start the new one |
| `exhaustMap` | **ignore** the new value until the current one finishes |

### The same input, four operators

Three clicks, at 0, 50 and 100 ms. Each click starts a "request" that answers after 120 ms, so
the requests overlap. The `tap` with an object logs when each inner observable is subscribed
(`start`), answers (`DONE`) and is unsubscribed before it finished (`cancel`).

```ts
import { concatMap, exhaustMap, map, mergeMap, switchMap, tap, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import assert from 'node:assert';

const cases: [typeof switchMap, string][] = [
  [mergeMap, '120ms A 49ms B 49ms C'],
  [concatMap, '120ms A 119ms B 119ms C'],
  [switchMap, '220ms C'],
  [exhaustMap, '120ms A'],
];

for (const [operator, expected] of cases) {
  const scheduler = new TestScheduler((actual, exp) => assert.deepStrictEqual(actual, exp));
  const events: string[] = [];
  const log = (text: string) => events.push(`${scheduler.now()} ${text}`);

  // a fake request: answers 120 ms after it starts
  const request = (click: string) =>
    timer(120).pipe(
      map(() => click),
      tap({
        subscribe: () => log(`start ${click}`),
        next: () => log(`DONE ${click}`),
        unsubscribe: () => log(`cancel ${click}`),
      }),
    );

  scheduler.run(({ cold, expectObservable }) => {
    const clicks$ = cold('A 49ms B 49ms C'); // clicks at 0, 50 and 100 ms
    expectObservable(clicks$.pipe(operator(request))).toBe(expected);
  });
  console.log(operator.name.padEnd(10), events.join(' · '));
}
```

```text
mergeMap   0 start A · 50 start B · 100 start C · 120 DONE A · 170 DONE B · 220 DONE C
concatMap  0 start A · 120 DONE A · 120 start B · 240 DONE B · 240 start C · 360 DONE C
switchMap  0 start A · 50 cancel A · 50 start B · 100 cancel B · 100 start C · 220 DONE C
exhaustMap 0 start A · 120 DONE A
```

The `expected` marbles passed too, so the results (the values that reach the subscriber) are:

| Operator | Results | Requests | Finished at |
|---|---|---|---|
| `mergeMap` | A at 120, B at 170, C at 220 | 3, overlapping | 220 ms |
| `concatMap` | A at 120, B at 240, C at 360 | 3, one after another | 360 ms |
| `switchMap` | C at 220 | 3, but A and B cancelled | 220 ms |
| `exhaustMap` | A at 120 | 1; B and C ignored | 120 ms |

Four different answers to "what did the user mean by clicking again?":

- **`mergeMap`** — "do all of them". Every result arrives, in the order the requests *finish*,
  which with a real server is not always the order they started.
- **`concatMap`** — "do all of them, one at a time, in order". Nothing is lost and the order is
  kept, but it is the slowest, and the queue grows if values come faster than they are handled.
- **`switchMap`** — "I changed my mind; only the latest counts". Look at the `cancel` entries:
  `switchMap` **unsubscribes** from the old inner observable, which runs its teardown, which (for
  `HttpClient` or `fromFetch`) aborts the request. That is Exercise 6.7's `AbortController` code,
  in one word.
- **`exhaustMap`** — "I am busy; ignore that". Clicks during the request are dropped, not
  queued.

### Which one when

| Situation | Operator | Why |
|---|---|---|
| search box, autocomplete, "load the selected item's details" | `switchMap` | only the answer for the **current** input matters; a late old answer would be wrong |
| a **Save** button | `exhaustMap` or `concatMap` | a double click must not save twice in parallel; `exhaustMap` ignores clicks while saving, `concatMap` saves again afterwards if every click must count |
| independent work in parallel: upload five files | `mergeMap` | nothing depends on anything else (`mergeMap(fn, 3)` limits it to 3 at a time) |
| order matters: a queue of writes, chat messages | `concatMap` | each one starts only after the previous one finished |

When unsure, think about the **second** value: should it cancel, wait, run alongside, or be
ignored?

One warning about `switchMap` for **writes**: cancelling a request stops your app from waiting
for the answer, but the request may already have reached the server. A "delete" cancelled by
`switchMap` may still have deleted. Use `switchMap` for reading, not for changing data.

---

## 7. Combining streams (slide 9)

Often you need values from more than one stream: a search term **and** a sort order, a user
**and** their settings. Four creation functions combine streams, and they differ in *when* the
result emits:

```ts
import { combineLatest, forkJoin, merge, Observable, zip } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';

type Combine = (a: Observable<string>, b: Observable<string>) => Observable<unknown>;

const combiners: Record<string, Combine> = {
  combineLatest: (a, b) => combineLatest([a, b]),
  merge: (a, b) => merge(a, b),
  forkJoin: (a, b) => forkJoin([a, b]),
  zip: (a, b) => zip(a, b),
};

for (const [name, combine] of Object.entries(combiners)) {
  const scheduler = new TestScheduler(() => {});
  const lines: string[] = [];
  scheduler.run(({ cold }) => {
    const letters$ = cold('a 99ms b 99ms (c|)');  // a at 0, b at 100, c and complete at 200
    const numbers$ = cold('50ms 1 99ms (2|)');    // 1 at 50, 2 and complete at 150
    combine(letters$, numbers$).subscribe({
      next: (v) => lines.push(`${scheduler.now()}:${JSON.stringify(v)}`),
      complete: () => lines.push(`${scheduler.now()}:complete`),
    });
  });
  console.log(name.padEnd(14), lines.join('  '));
}
```

```text
combineLatest  50:["a","1"]  100:["b","1"]  150:["b","2"]  200:["c","2"]  200:complete
merge          0:"a"  50:"1"  100:"b"  150:"2"  200:"c"  200:complete
forkJoin       200:["c","2"]  200:complete
zip            50:["a","1"]  150:["b","2"]  150:complete
```

| Function | Emits | Think of it as |
|---|---|---|
| `combineLatest([a$, b$])` | `[latestA, latestB]` whenever **either** emits, once both have a value | a form: recompute when any field changes |
| `merge(a$, b$)` | every value from either, as it comes | several event sources into one: "refresh" clicks **and** a timer |
| `forkJoin([a$, b$])` | `[lastA, lastB]` **once**, when all have completed | `Promise.all` ([Class 09](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#running-several-promises-all-allsettled-race-any)): several HTTP requests in parallel |
| `zip(a$, b$)` | pairs: first with first, second with second | rarely needed |

- `combineLatest` is silent until **every** input has emitted once — nothing came out at 0 ms,
  because `numbers$` had no value yet. Give a slow input a starting value with `startWith`.
- `forkJoin` needs streams that **complete**; `forkJoin([interval(1000), ...])` never emits.
  HTTP requests complete after one value, which is why `forkJoin` and HTTP go together. If one
  input errors, `forkJoin` errors, like `Promise.all`.
- `combineLatest` is the observable cousin of `computed`
  ([Class 16, section 3](../../Lecture08/Materials/Class16-Signals.md#3-computed-slide-5)):
  "whenever any of these change, recompute". With signals you do not have to list the inputs.

---

## 8. Hot, cold and subjects (slide 10)

### Cold and hot

An observable that starts a new producer **for each subscriber** is **cold**. One that has a
single producer **shared** by all subscribers is **hot**. Here subscriber B joins 250 ms after
A, first to a cold `interval`, then to one passed through `share()`:

```ts
import { interval, share, take } from 'rxjs';

const cold$ = interval(100).pipe(take(4));
cold$.subscribe((n) => console.log('cold A', n));
setTimeout(() => cold$.subscribe((n) => console.log('cold B', n)), 250);

setTimeout(() => {
  console.log('--- shared');
  const hot$ = interval(100).pipe(take(4), share());
  hot$.subscribe((n) => console.log('shared A', n));
  setTimeout(() => hot$.subscribe((n) => console.log('shared B', n)), 250);
}, 1000);
```

```text
cold A 0
cold A 1
cold A 2
cold B 0
cold A 3
cold B 1
cold B 2
cold B 3
--- shared
shared A 0
shared A 1
shared A 2
shared B 2
shared A 3
shared B 3
```

- **Cold:** B got its **own** interval and started at `0`; two timers ran. Most observables you
  create are cold: `of`, `from`, `interval`, `timer`, `HttpClient` requests. Two subscribers to
  a cold `http.get(...)` send two requests.
- **Hot:** with `share()`, the first subscriber starts the source and later ones join the same
  run. B joined at 250 ms and got `2` and `3`, at the same moment as A; it missed the earlier
  values, the way you miss the start of a live broadcast. DOM events are naturally hot: there is
  one button, and it is clicked whether you listen or not.

### `shareReplay`: share, and give latecomers the last value

Often you want "one request, and whoever asks later gets the answer too":

```ts
import { defer, map, shareReplay, timer } from 'rxjs';

const user$ = defer(() => {
  console.log('request sent');
  return timer(100).pipe(map(() => ({ name: 'Ana' })));
}).pipe(shareReplay(1));

user$.subscribe((u) => console.log('header got', u.name));
user$.subscribe((u) => console.log('sidebar got', u.name));
setTimeout(() => user$.subscribe((u) => console.log('profile page got', u.name)), 300);
```

```text
request sent
header got Ana
sidebar got Ana
profile page got Ana
```

(`defer` creates the observable on subscribe; it is here so we can log when the "request" is
made.) Three subscribers, **one** request; the profile page arrived 200 ms after the answer and
got it from the replay. `shareReplay(1)` is a simple cache.

### Subjects: an observable you push into

A **`Subject`** is both an observable (you can subscribe to it) and an observer (you can call
`next`, `error` and `complete` on it). It is Class 11's `createNotifier` with the full contract,
and it is **hot**: each value goes to whoever is subscribed at that moment.

```ts
import { BehaviorSubject, ReplaySubject, Subject } from 'rxjs';

const subject = new Subject<string>();
subject.subscribe((v) => console.log('Subject, early:', v));
subject.next('one');
subject.subscribe((v) => console.log('Subject, late: ', v));
subject.next('two');

const current = new BehaviorSubject<number>(0);
current.subscribe((v) => console.log('Behavior, early:', v));
current.next(1);
current.next(2);
current.subscribe((v) => console.log('Behavior, late: ', v));
console.log('Behavior, value now:', current.value);

const replay = new ReplaySubject<string>(2);
replay.next('a');
replay.next('b');
replay.next('c');
replay.subscribe((v) => console.log('Replay(2), late:', v));
```

```text
Subject, early: one
Subject, early: two
Subject, late:  two
Behavior, early: 0
Behavior, early: 1
Behavior, early: 2
Behavior, late:  2
Behavior, value now: 2
Replay(2), late: b
Replay(2), late: c
```

| Subject | A late subscriber gets | Use it for |
|---|---|---|
| `Subject` | nothing from the past | events: "saved", "logged out", "refresh now" |
| `BehaviorSubject(initial)` | the **current value** at once | state: the current user, the cart; read it with `.value` |
| `ReplaySubject(n)` | the last `n` values at once | "the last few messages" |

A `BehaviorSubject` is the closest thing in RxJS to a **signal**: it always has a current value,
you can read it synchronously (`current.value`, like `count()`), and you set it (`next(v)`, like
`set(v)`). Before signals, Angular services kept their state in `BehaviorSubject`s, and you will
read a lot of that code. Section 10 compares the two.

Treat a subject like the writable signal in
[Class 17](../../Lecture09/Materials/Class17-ServicesDI.md#5-state-in-a-service-slide-7): keep it
**private** and expose `subject.asObservable()`, so outside code can listen but not call `next`.

---

## 9. Errors and completion (slide 11)

### An error ends the stream

A stream can fail only once. After `error`, nothing more is delivered — not even `complete` —
and the teardown runs:

```ts
import { catchError, finalize, Observable, of } from 'rxjs';

const broken$ = new Observable<number>((subscriber) => {
  subscriber.next(1);
  subscriber.error(new Error('boom'));
  subscriber.next(2);       // ignored: the stream is already over
  subscriber.complete();    // ignored too
});

broken$.pipe(finalize(() => console.log('finalize'))).subscribe({
  next: (v) => console.log('next', v),
  error: (e) => console.log('error', e.message),
  complete: () => console.log('complete'),
});

console.log('---');
broken$.pipe(catchError(() => of(-1))).subscribe({
  next: (v) => console.log('next', v),
  complete: () => console.log('complete'),
});
```

```text
next 1
error boom
finalize
---
next 1
next -1
complete
```

### `catchError`: recover or replace

`catchError(fn)` catches an error from **above** it in the pipe and **replaces the failed
stream** with the observable that `fn` returns. Above, the replacement was `of(-1)`: the
subscriber got `-1` and a normal `complete`. The usual choices are a fallback value
(`of([])`), nothing (`EMPTY`), or logging and failing anyway
(`return throwError(() => err)`, like re-throwing from a `catch` block).

Mind the word *replaces*. `catchError` does **not** resume the stream that failed; that stream
is over. It is the same as a `.catch` in the middle of a promise chain
([Class 09](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md#where-you-put-catch-matters)),
but for a stream the consequences are much bigger.

### Where you put `catchError` decides whether the search box survives

A fake search API that fails for the term `"x"`. The user searches for `"ohrid"`, `"x"` and
`"bitola"`, 50 ms apart:

```ts
import { catchError, map, Observable, of, switchMap, take, tap, throwError, timer } from 'rxjs';

// a fake search API: fails for "x", otherwise answers after 10 ms
function search(term: string): Observable<string[]> {
  if (term === 'x') return throwError(() => new Error(`server error for "${term}"`));
  return timer(10).pipe(map(() => [`${term}-1`, `${term}-2`]));
}

// the user searches for three things, 50 ms apart
const terms$ = timer(0, 50).pipe(
  take(3),
  map((i) => ['ohrid', 'x', 'bitola'][i]!),
  tap((term) => console.log(`  typed "${term}"`)),
);

function run(name: string, results$: Observable<string[]>) {
  console.log(name);
  return new Promise<void>((done) => {
    results$.subscribe({
      next: (r) => console.log('    results:', r),
      error: (e) => { console.log('    ERROR:', e.message); done(); },
      complete: () => { console.log('    complete'); done(); },
    });
  });
}

await run('no catchError', terms$.pipe(
  switchMap((term) => search(term)),
));

await run('catchError outside switchMap', terms$.pipe(
  switchMap((term) => search(term)),
  catchError(() => of([])),
));

await run('catchError inside switchMap', terms$.pipe(
  switchMap((term) => search(term).pipe(catchError(() => of([])))),
));
```

```text
no catchError
  typed "ohrid"
    results: [ 'ohrid-1', 'ohrid-2' ]
  typed "x"
    ERROR: server error for "x"
catchError outside switchMap
  typed "ohrid"
    results: [ 'ohrid-1', 'ohrid-2' ]
  typed "x"
    results: []
    complete
catchError inside switchMap
  typed "ohrid"
    results: [ 'ohrid-1', 'ohrid-2' ]
  typed "x"
    results: []
  typed "bitola"
    results: [ 'bitola-1', 'bitola-2' ]
    complete
```

1. **No `catchError`:** the error of one request travels out of `switchMap` and **kills the whole
   pipeline**. "bitola" is never even typed — the subscription to `terms$` is gone.
2. **`catchError` outside:** it *looks* fine — the user saw `[]`, no error. But `catchError`
   replaced the **whole** stream, terms included, with `of([])`, which completed. The search box
   is **dead**: "bitola" is never searched, and in a real app the user keeps typing and nothing
   happens, with no error anywhere. This is the worst of the three, because it hides the bug.
3. **`catchError` inside**, on the inner observable: only the **one request** that failed is
   replaced by `of([])`. The outer stream never sees an error, and "bitola" works.

The rule: **for a stream that must keep running — a search box, clicks, anything driven by the
user — catch errors on the inner observable, inside the `switchMap` (or `mergeMap`,
`concatMap`, `exhaustMap`).** An error should end one request, not the feature.

### `retry`

`retry(n)` resubscribes to the source after an error, up to `n` times. Because an observable is
lazy, resubscribing **runs it again** — for HTTP, it sends the request again. A promise cannot
do that: once rejected, it stays rejected, which is why `retry` in
[Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#why-retry-takes-a-function--and-withtimeout-does-not)
had to take a function.

```ts
import { defer, of, retry, throwError } from 'rxjs';

let attempt = 0;
const flaky$ = defer(() => {
  attempt++;
  console.log('attempt', attempt);
  return attempt < 3 ? throwError(() => new Error('503')) : of('data');
});
flaky$.pipe(retry(3)).subscribe({
  next: (v) => console.log('next', v),
  error: (e) => console.log('error', e.message),
});
```

```text
attempt 1
attempt 2
attempt 3
next data
```

The subscriber never saw the two failures. Had all four tries failed, the last error would have
reached `error`. `retry({ count: 3, delay: 1000 })` waits between attempts. Only retry what is
safe to repeat (reading, yes; paying, no), and put `retry` before `catchError` on the inner
observable: retry first, then give up with a fallback.

### `finalize`, and knowing whether a stream ends

`finalize(fn)` runs when the subscription ends **for any reason** — complete, error, or
unsubscribe (both shown above, in section 5 and in this section). It is `finally` for streams:
hide the loading spinner, close the connection.

Some streams complete (`of`, `timer(ms)`, an HTTP request) and some never do (`interval`,
`fromEvent`, a `Subject`). Both are fine. What matters is knowing **which kind you have**: it
decides whether you must unsubscribe (section 4), and whether `forkJoin` and `lastValueFrom`
will ever produce anything (sections 7 and 3).

---

## 10. Observables beyond RxJS (slide 12)

### RxJS: the library Angular uses

RxJS (Reactive Extensions for JavaScript) is one implementation of observables, and by far the
most used. The idea came from Microsoft's Reactive Extensions for .NET and has been ported to
many languages (RxJava, RxSwift, …). Angular has depended on RxJS since Angular 2, and Angular
22 still uses RxJS 7.8: a new project gets `"rxjs": "~7.8.0"` in its `package.json`, so you do
not install it yourself.

Signals have taken over the job of holding **state** in Angular, so not every component needs
RxJS any more. But `HttpClient`, the router's events and parts of the forms API still give you
observables, and RxJS is still the best tool for **events over time**.
[Class 20](Class20-AngularObservables.md) shows how the two meet: the `async` pipe, `toSignal`,
`toObservable`, and automatic clean-up.

### Signals and observables: values now vs events over time

Signals ([Class 16](../../Lecture08/Materials/Class16-Signals.md)) and observables both "notify
when something changes", so why does Angular have both? They answer different questions:

| | Signal | Observable |
|---|---|---|
| answers | "what is the value **now**?" | "what **happened**, and when?" |
| always has a value | yes; read it any time | no; a value exists only when emitted |
| reading | synchronous, from anywhere | subscribe, and wait to be called |
| time | irrelevant; only the latest value matters | central: debounce, delay, cancel, order |
| subscriptions | automatic (templates, `computed`, `effect`) | manual; you must clean up |
| completion, errors | no such thing | part of the contract |
| typical use | component and service state | HTTP, user input over time, WebSockets |

A signal is roughly a `BehaviorSubject` whose subscriptions are managed for you and which
forgets history: set it to `1`, `2`, `3` in one go, and the template only ever sees `3`. For
state, that is exactly right; nobody wants to render the values in between. For keystrokes,
where "wait 300 ms after the *last* one, then cancel the previous request" is the whole point,
you need the events themselves, with their timing. A good rule of thumb: **state in signals,
events and async work in observables, convert at the edge** (Class 20).

### A native `Observable` in Chrome and Edge

Observables may also become part of the web platform. At the time of writing, Chrome and Edge
**135** and later ship a native `Observable`; Firefox and Safari do not have it. The entry
point is a new method on every `EventTarget`, `when`:

```js
// Chrome / Edge 135+ only, at the time of writing
button.when('click')
  .filter((e) => e.target.matches('.delete'))
  .map((e) => e.target.dataset.id)
  .takeUntil(form.when('submit'))
  .subscribe({ next: (id) => console.log('delete', id) });
```

(While it was being designed the method was called `.on()`; it was renamed to `.when()` before
shipping, so older articles use the old name.)

- The **ideas** are the ones from this class: lazy, subscribe with an observer, teardown,
  `takeUntil`, `filter`, `map`.
- The **operators are methods** on the observable (`.filter(...)`, `.map(...)`), not functions
  in a `pipe`.
- Some methods that produce a single answer return a **promise**: `.first()`, `.toArray()`,
  `.forEach()`.

It does not replace RxJS in Angular: it is not in every browser, and it has far fewer
operators. For the current status, see MDN's **Observable API** page,
<https://developer.mozilla.org/en-US/docs/Web/API/Observable_API>.

### The ideas are the same everywhere

Whatever library or platform you meet, ask the same questions:

- When does the work start? (lazy: on subscribe)
- How many values, and does it end? (`complete`, `error`, or never)
- How do I stop it, and what is cleaned up? (`unsubscribe`, teardown, `finalize`)
- A new value arrives while the old work runs: cancel, queue, run alongside, or ignore?
  (`switchMap`, `concatMap`, `mergeMap`, `exhaustMap`)
- Where do I catch errors so the stream survives? (on the inner observable)

---

## 11. Common mistakes

1. **Forgetting to unsubscribe.** A subscription to `interval`, `fromEvent` or a `Subject` lives
   until you end it, and keeps the callback (and the component) alive. Use `take` /
   `takeUntil`, or let Angular subscribe for you (Class 20).
2. **Expecting something to happen without `subscribe`.** `http.get(url)` or `search(term)` on
   its own does nothing. No subscriber, no request.
3. **Subscribing twice and doing the work twice.** Two subscriptions to a cold observable are two
   runs: two timers, two requests. Subscribe once, or use `share` / `shareReplay`.
4. **`map` where you needed `switchMap`.** `terms$.pipe(map((t) => search(t)))` is an observable
   of observables, and the requests are never sent.
5. **Subscribing inside `subscribe`.** `terms$.subscribe((t) => search(t).subscribe(show))`
   seems to work, but nothing cancels old searches, nothing unsubscribes the inner ones, and the
   order of results is up to the network. Use `switchMap` and subscribe once.
6. **`switchMap` for writes.** It cancels the *waiting*, not necessarily the server's work. For
   saving, use `exhaustMap` or `concatMap`.
7. **`catchError` in the outer pipe of a long-lived stream.** It replaces the whole stream with a
   fallback that completes, and the search box silently stops working. Catch on the inner
   observable.
8. **Expecting `complete` after `unsubscribe()`.** Unsubscribing just stops listening. For
   clean-up that must always happen, use `finalize`.
9. **`forkJoin` or `lastValueFrom` on a stream that never completes.** They wait for the end,
   forever. Add `take(1)`, or use `firstValueFrom` / `combineLatest`.
10. **Side effects inside `map` or `filter`.** Keep them pure; log with `tap`, act in
    `subscribe`.
11. **Old APIs in new code.** `toPromise()`, `subscribe(next, error, complete)` with three
    functions, imports from `'rxjs/operators'`. Use `firstValueFrom` / `lastValueFrom`, an
    observer object, and `'rxjs'`.
12. **A public `Subject` in a service.** Anybody can call `next` on it. Keep it private and
    expose `asObservable()`, as you expose `asReadonly()` for a signal.

---

## 12. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Observable** | a lazy source of zero or more values over time, then maybe `complete` or `error` | `new Observable(...)`, `interval(100)` |
| **Observer** | an object with `next`, `error` and `complete` callbacks | `subscribe({ next, error, complete })` |
| **Subscription** | what `subscribe` returns; `unsubscribe()` stops it | `sub.unsubscribe()` |
| **Teardown** | the function an observable returns to clean up | `clearTimeout`, `controller.abort()` |
| **Observable contract** | `next` any number of times, then at most one `error` or `complete` | sections 2 and 9 |
| **Push / pull** | the producer decides when (push) vs the consumer asks (pull) | promises and observables push |
| **Eager / lazy** | starts on creation (a promise) vs on subscribe (an observable) | section 3 |
| **Creation function** | a function that makes an observable | `of`, `from`, `interval`, `timer`, `fromEvent` |
| **Operator** | a function from an observable to a new observable | `map`, `filter`, `debounceTime` |
| **`pipe`** | chains operators, left to right | `obs$.pipe(filter(...), map(...))` |
| **Higher-order mapping** | mapping each value to an observable and subscribing to it | `switchMap`, `mergeMap`, `concatMap`, `exhaustMap` |
| **Inner / outer observable** | the per-value observable vs the stream that produces the values | the request vs the search terms |
| **Debounce** | wait until the source is quiet, then emit the latest value | `debounceTime(300)` |
| **Marble diagram** | a picture (or string) of values on a time line | `'a 99ms b 99ms (c\|)'` |
| **`TestScheduler`** | runs RxJS time on a virtual clock, for tests | `rxjs/testing` |
| **Cold observable** | starts a new producer for each subscriber | `interval`, `HttpClient` requests |
| **Hot observable** | one producer shared by all subscribers | DOM events, subjects, `share()` |
| **Subject** | an observable you can push values into | `Subject`, `BehaviorSubject`, `ReplaySubject` |
| **`BehaviorSubject`** | a subject that always has a current value | `current.value` |
| **`catchError`** | replaces a failed stream with another observable | inside the `switchMap` |
| **`finalize`** | runs on complete, error or unsubscribe | hiding a spinner |
| **Memory leak** | something kept alive after nobody needs it | a forgotten `interval` subscription |
| **Native Observable** | the web platform's own observable, Chrome and Edge 135+ | `element.when('click')` |

---

## Further reading

- **RxJS: Overview** — observables, observers, subscriptions and subjects —
  <https://rxjs.dev/guide/overview>
- **RxJS: Operators** — operators by category, and how to read marble diagrams —
  <https://rxjs.dev/guide/operators>
- **RxJS: Marble testing** — `TestScheduler` and the full marble syntax —
  <https://rxjs.dev/guide/testing/marble-testing>
- **RxJS: Conversion to promises** — why `toPromise` is deprecated —
  <https://rxjs.dev/deprecations/to-promise>
- **RxMarbles** — interactive marble diagrams; drag the marbles and watch the output change —
  <https://rxmarbles.com>
- **MDN: Observable API** — the native observable and its browser support —
  <https://developer.mozilla.org/en-US/docs/Web/API/Observable_API>
- **Class 09 — Asynchronous JavaScript**: callbacks, promises, `Promise.all`, where to put
  `catch` — [Class09-AsynchronousJavaScript.md](../../Lecture05/Materials/Class09-AsynchronousJavaScript.md)
- **Class 10 — Web APIs and Fetch**: `AbortController` and the search box —
  [Class10-WebapiFetch.md](../../Lecture05/Materials/Class10-WebapiFetch.md#7-timeouts-and-cancellation-slide-6)
- **Exercises 05**: "Only the latest search counts", the problem `switchMap` solves —
  [Exercises05-Tasks.md](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#67--only-the-latest-search-counts)
- **Class 11 — Object-Oriented JavaScript**: the Observer pattern —
  [Class11-ObjectOrientedJavaScript.md](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#observer)
- **Class 12 — Functional JavaScript**: pure functions, `pipe` and composition —
  [Class12-FunctionalJavaScript.md](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#7-functional-techniques-agenda)
- **Lecture 06, Demo 3**: the report that Exercise 2 turns into an observable pipeline —
  [03-loop-to-pipeline.ts](../../Lecture06/Materials/Demos/03-loop-to-pipeline.ts)
- **Class 16 — Signals**: the other side of "values now vs events over time" —
  [Class16-Signals.md](../../Lecture08/Materials/Class16-Signals.md)
- **Class 20 — Observables in Angular**: the `async` pipe, `toSignal`, `HttpClient` and clean-up —
  [Class20-AngularObservables.md](Class20-AngularObservables.md)
- **The exercises** — [Exercises10-Tasks.md](../Exercises/Exercises10-Tasks.md)
- **The quiz** — "What does it emit?" in [Quiz/index.html](Quiz/index.html)

---

*Internet Programming · UACS · Lecture 10*
