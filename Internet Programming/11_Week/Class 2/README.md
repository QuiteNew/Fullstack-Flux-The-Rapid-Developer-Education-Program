# Class 22 — Testing, Accessibility and Reviewing AI Code

Companion notes for `Class22-QualityAndReview.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

Since Lecture 07 you have been writing Angular with an AI assistant at your side, and since
[Class 14](../../Lecture07/Materials/Class14-DevelopingWithAI.md) the rule has been the same:
**you own the code you submit, and you must be able to explain every line.** This class is
about the tools that let you keep that promise when the code arrives faster than you can read
it. It brings back four things from earlier lectures:

- **Lecture 05** — the `check.ts` files that tested your API modules in Node with a **fake
  `fetch`** ([4.7 — Test without the network](../../Lecture05/Exercises/Group1/Exercises05-Tasks.md#47--test-without-the-network)).
  Those were tests already; today they get a proper test runner.
- **Lecture 07 and 08** — the legacy movie list that compiled without a warning and then stayed
  on "Loading…" forever, because it set plain fields inside `subscribe()` in a zoneless,
  OnPush app ([Class 16, "The Loading… bug from Lecture 07"](../../Lecture08/Materials/Class16-Signals.md#the-loading-bug-from-lecture-07)).
  The same bug comes back in section 8, in code "written by an AI".
- **Lecture 08 and 09** — `track` in `@for`
  ([Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#for-and-track)), OnPush
  and zoneless change detection ([Class 16, section 7](../../Lecture08/Materials/Class16-Signals.md#7-change-detection-in-2026-slide-9)),
  and lazy routes ([Class 18, section 6](../../Lecture09/Materials/Class18-Routing.md#6-lazy-loading-slide-8)).
  They return in section 7 as performance tools.
- **Lecture 10** — `switchMap` and the search box
  ([Class 20, section 6](../../Lecture10/Materials/Class20-AngularObservables.md#6-a-search-box-slide-8)),
  the search lab in [Lecture 10's `Demos/`](../../Lecture10/Materials/Demos/search-lab), and
  "[Server shape, client shape](../../Lecture10/Materials/Class20-AngularObservables.md#server-shape-client-shape)",
  where `likes` arrives from the server as text.

The forms in the examples (Signal Forms, and the reactive version an assistant would write)
are explained in [Class 21](Class21-Forms.md). Here they only appear as something to test.

The main question of the class: **how do you know that code is good**, when you did not write
it, or wrote it together with a machine? The short answer, which the rest of these notes
explain: **a test only counts if it fails when the code is broken; an audit tool finds only
the mechanical problems; and a review is a checklist you go through, not a feeling you have.**

Every example comes from the Lecture 11 solution project (`Lecture11/Exercises/solution`).
Its lockfile installs Angular **22.3.2**, Vitest 5 and jsdom 31 (the test environment that
pretends to be a browser), plus `axe-core` 4.11 for the accessibility checks. Its 35 tests
pass. The numbers in these notes were measured, not estimated:

- the mutation results in section 5 come from the solution's `npm run mutate` script, run
  twice with the same result;
- the axe results in section 6 are what the spec asserts (in jsdom), plus one run of the same
  axe version in a real browser, on the solution's `/accessibility` page;
- the contrast ratios in section 6 were computed with the WCAG formula;
- the lazy chunk in section 7 is from `ng build`'s output, and the "downloaded only on scroll"
  claim was checked in a production build in the browser;
- the three bugs in section 8 were seen in the browser, against json-server.

Claims about the `@defer` triggers were checked with a temporary test written for these notes
against the same project. Where a claim comes from the type definitions in `node_modules`, or
from a package's own description, the notes say so.

The app has one page per exercise in [Exercises11-Tasks.md](../Exercises/Exercises11-Tasks.md).
The ones this class is about:

| Page | Exercise | What it shows |
|---|---|---|
| — (no page) | [3](../Exercises/Exercises11-Tasks.md#exercise-3--tests-by-ai) | `post-stats.ts`, two spec files, and `npm run mutate` |
| `/accessibility` | [4](../Exercises/Exercises11-Tasks.md#exercise-4--accessibility-audit) | the same newsletter box, before and after an audit |
| `/defer` | [5](../Exercises/Exercises11-Tasks.md#exercise-5--deferred-loading) | a chart loaded with `@defer (on viewport)` |
| `/ai-feature` | [6](../Exercises/Exercises11-Tasks.md#exercise-6--review-an-ai-feature-homework) | an "AI-written" search page, and its review in `REVIEW.md` |

`/register`, `/register-reactive` and `/posts` belong to Class 21, but their tests appear here
too, because they show how to test behaviour.

**Contents**

3. [Why test?](#3-why-test-slide-3)
4. [Testing with Vitest](#4-testing-with-vitest-slide-4)
5. [AI-written tests](#5-ai-written-tests-slide-5)
6. [Accessibility](#6-accessibility-slide-6)
7. [Performance](#7-performance-slide-7)
8. [Reviewing AI code: a checklist](#8-reviewing-ai-code-a-checklist-slide-8)
9. [The Web Codegen Scorer](#9-the-web-codegen-scorer-slide-9)
10. [Common mistakes](#10-common-mistakes)
11. [Vocabulary](#11-vocabulary)

---

## 3. Why test? (slide 3)

### You have done it before: Lecture 05's fake fetch

In Lecture 05, every API exercise came with a `check.ts`. It ran your `jokes.ts` in Node, with
the real `fetch` replaced by a fake that returned prepared answers and recorded which URLs it
was asked for:

```ts
globalThis.fetch = async (input) => {
    requested.push(String(input));
    return new Response(JSON.stringify(body), { status: 200 });
};
```

Then it checked the URLs, a 404, no network, a response in the wrong shape. That is a unit
test in everything but name:

- it runs **your code**, not a copy of it;
- it replaces the **slow, unreliable part** (the network) with a fake the test controls;
- it checks **results you can name in advance**: "this URL", "this error message".

Angular's testing tools do the same three things, with less ceremony. `HttpTestingController`
(section 4) is Lecture 05's fake `fetch`, built in.

### Confidence to change code

Why bother? Not mainly to find bugs on the day you write the code: on that day you are looking
at it anyway. Tests pay off **later**, when you change something:

- You replace a `FormGroup` with Signal Forms (Class 21). Does registration still work? The
  same eight behaviour tests run against both versions and say yes (section 5).
- You change the sort in `mostLiked`. Does the tie-break still hold? One test says so in a few
  milliseconds; clicking through the app to find two posts with equal likes would take minutes.
- You upgrade Angular. Do the forty pages still work? Nobody clicks through forty pages after
  every upgrade.

Without tests, every change is a small bet. With good tests, it is a check you run. The
backend course has the same idea with JUnit: a Spring Boot service with tests can be
refactored; one without tests can only be patched carefully.

### AI writes code fast — tests keep it honest

An assistant can produce two hundred lines in ten seconds. You cannot read two hundred lines
in ten seconds, and you certainly cannot click through every case they handle. That changes
the balance:

- Writing code used to be the slow part. Now **checking** it is.
- Code that "seems to work in a quick try" is the normal output of an assistant. The search
  page in section 8 seems to work in a quick try, and has three bugs a user will hit.
- An assistant is confident whether it is right or wrong. A failing test is not a matter of
  confidence.

So tests are no longer just good practice for large teams. They are how one person keeps
control over code that one person did not type. But that only works if the tests themselves
are good, and section 5 shows that tests written by an assistant often are not.

### What a good test is

A working definition, used for the rest of these notes. A good test:

1. **fails when the code is broken.** This is the whole point, and it is measurable: break the
   code on purpose and see whether the test notices (that is **mutation testing**, section 5).
   A test that passes whatever the code does is decoration.
2. **tests behaviour a user or caller can see, not implementation details.** "Typing a
   too-short password shows 'Use at least 8 characters.'" is behaviour. "The component calls
   `validatePassword` once" is an implementation detail: it breaks when you refactor, even
   when nothing is wrong.
3. **has expected values worked out independently.** By hand, from the specification, never
   by running the same formula the code uses. If the test computes `posts.reduce(...)` the way
   the code does, it agrees with every bug in that formula.
4. **covers the edge cases.** The empty list, the tie, the last minute of the month, the `(`
   in a search box. Happy-path tests pass on the day you write them; edge cases are where the
   bugs live.

Keep these four in mind. Section 5 measures two test files against them.

---

## 4. Testing with Vitest (slide 4)

### `ng test` runs Vitest

In Angular 22, `ng new` sets up **Vitest** as the test runner: `vitest` (`^5`) and `jsdom`
(`^31`) are in `devDependencies`, `angular.json` uses the `@angular/build:unit-test` builder,
and `ng test` runs it. You saw it briefly in
[Class 13](../../Lecture07/Materials/Class13-ModernAngular.md#vitest-and-esbuildvite). Older
projects and most tutorials still use Karma and Jasmine; the syntax of the tests is almost the
same, the runner around them is not.

The commands you need:

```bash
ng test                                   # watch mode: runs again when a file changes
ng test --watch=false                     # run once, then exit (what CI and scripts use)
npx ng test --watch=false --include src/app/stats/post-stats.spec.ts   # one file only
```

The last form is the one the solution's mutation script uses (section 5).

Tests run in **jsdom**, a browser imitation written in JavaScript. It has a DOM, events,
`querySelector` and `fetch`-like APIs. It does **not** lay out or paint the page, so it knows
nothing about sizes, colours on screen, or what is visible. That limit matters twice in this
class: axe cannot measure contrast in jsdom (section 6), and jsdom has no
`IntersectionObserver`, so `@defer (on viewport)` cannot fire there by itself (section 7).

The test files' TypeScript config, `tsconfig.spec.json`, lists `"types": ["vitest/globals"]`.
That is why `describe`, `it`, `expect` and `vi` are available in every spec without an import.
The solution also adds `src/**/*.behaviour.ts` to its `include`, for the shared behaviour tests
in section 5.

### `describe`, `it`, `expect`

The whole vocabulary of a unit test fits in three functions. From
`src/app/stats/post-stats.spec.ts`:

```ts
describe('post-stats', () => {
  it('totalLikes adds them up, and is 0 for no posts', () => {
    expect(totalLikes(posts)).toBe(95);
    expect(totalLikes([])).toBe(0);
  });
});
```

- **`describe`** groups tests under a name. It is only for organising and for the report.
- **`it`** is one test. Its name should read as a sentence about behaviour: "totalLikes adds
  them up, and is 0 for no posts". When it fails, that sentence is what you read in the report.
- **`expect(actual)`** followed by a **matcher** is one check. The common matchers:

| Matcher | Passes when | Use for |
|---|---|---|
| `toBe(x)` | `Object.is(actual, x)` | numbers, strings, booleans, the same object |
| `toEqual(x)` | the same structure, deeply | arrays and objects you build in the test |
| `toContain(x)` | an array has the item, or a string has the substring | messages on the page |
| `toBeNull()` | `null` | "the chart is not there yet" |
| `toThrow()` | the function throws | invalid input |
| `toHaveBeenCalledOnce()` | a spy was called exactly once | `window.confirm` |

And the weak ones, which section 5 is about: `toBeDefined()`, `toBeTruthy()`, and
`typeof … toBe('number')`. They pass for almost any answer. `NaN` is defined, truthy-checked
results can be wrong, and `typeof NaN` is `'number'`.

`beforeEach` runs before every test in its `describe`, `afterEach` after. Use them for setup
that every test needs, and keep data that a test changes **inside** the test (the shared-fixture
mistake in section 5 shows why).

### TestBed: create components and services

Pure functions like `totalLikes` need no Angular at all. Components and services do: they use
`inject()`, they have templates, they need providers. **`TestBed`** is a small Angular
application built for one test. You configure its providers, then ask it to create a component.
From `src/app/defer/defer-page.spec.ts`:

```ts
TestBed.configureTestingModule({
  providers: [provideHttpClient(), provideHttpClientTesting()],
  // Manual: the test decides when the block moves on, instead of waiting for a viewport.
  deferBlockBehavior: DeferBlockBehavior.Manual,
});
const http = TestBed.inject(HttpTestingController);
const fixture = TestBed.createComponent(DeferPage);
```

- `configureTestingModule({ providers })` is the test's `app.config.ts`.
- `TestBed.inject(Service)` gets a service, exactly like `inject()` in a component.
- `TestBed.createComponent(C)` returns a **fixture**: a handle on the component in the test.
  `fixture.nativeElement` is its DOM element, and `fixture.componentInstance` is the class
  instance (rarely needed if you test behaviour).

Then you interact with the DOM the way a user would, and let Angular catch up:

- `fixture.detectChanges()` updates the view now;
- `TestBed.tick()` runs Angular's pending work (effects, change detection) now;
- **`await fixture.whenStable()`** waits until Angular has nothing pending.

`whenStable()` is the one you will use most, and it has two edges worth knowing, both seen in
the solution's tests:

- It **waits for open requests** from `httpResource` and from Signal Forms' `validateHttp`.
  If the test has not answered such a request yet, `whenStable()` waits for it, and the test
  hangs. That is why `registration.behaviour.ts` uses its own `settle()` (tick, one microtask,
  `detectChanges`) while the username check is still open.
- It does **not** wait for code after an `await` inside a Signal Forms submission action. The
  welcome message appears a few promise steps after the server answers, so the behaviour tests
  wait a few milliseconds (`afterSubmit()`) and then call `whenStable()` again. Class 21 has
  the details.

### Fakes for HTTP and services

A component test should not depend on a running json-server, for the same reasons Lecture 05's
checks did not depend on the Chuck Norris API: it is slow, it can be down, and you cannot make
it return a 500 on demand.

**`provideHttpClientTesting()`** swaps the real HTTP backend for a fake one, and
**`HttpTestingController`** lets the test play the server:

```ts
http.expectOne(`${API}/posts`).flush([
  { id: '1', userId: 1, title: 'Popular', body: '', likes: '100' },
  { id: '2', userId: 1, title: 'Less so', body: '', likes: '12' },
]);
```

- **`expectOne(url)`** asserts that exactly one request to that URL is open, and returns it.
  You can also match on method: `expectOne({ method: 'PATCH', url: … })`.
- **`flush(body)`** answers it. `flush(body, { status: 500, statusText: 'Server Error' })`
  answers with an error.
- **`request.body`** is what the app sent. The edit-form test checks that a `PATCH` carries
  likes as text (the server's shape), and the registration test checks that the password is
  **not** sent.
- **`verify()`** in `afterEach` fails the test if a request was made that nobody expected.

Note the data in the `flush` above: `likes: '100'`, a string, because that is what json-server
really sends. Fake data in the server's shape tests your `parse` function as well; fake data in
the client's shape would hide the bug from section 8.

The solution uses three more fakes:

- **`RouterTestingHarness`** (from `@angular/router/testing`) runs a real router in the test.
  `harness.navigateByUrl('/posts/2/edit')` opens the edit page through its route, so the
  `:id` input binding and the `canDeactivate` guard really run (`src/app/posts/post-edit.spec.ts`).
- **`vi.spyOn(window, 'confirm').mockReturnValue(false)`** replaces the browser's confirm
  dialog with a spy that answers "Cancel". The test then checks that the guard asked
  (`toHaveBeenCalledOnce()`) and that the URL did not change. `vi.restoreAllMocks()` in
  `afterEach` puts the real `confirm` back.
- **`DeferBlockBehavior.Manual`** lets the test decide when a `@defer` block moves from
  placeholder to loading to complete (section 7).

If you know Spring Boot testing, the parallels are close: `TestBed` plays the role of a small
test application context, `HttpTestingController` the role of a mocked HTTP layer, and
`vi.spyOn` the role of a Mockito spy.

---

## 5. AI-written tests (slide 5)

Ask an assistant "write tests for this file" and you get tests in seconds. They are formatted
well, they have sensible names, and they all pass. The question is whether they **test**
anything. Exercise 3 answers that with numbers.

### The code: four pure functions

`src/app/stats/post-stats.ts`:

```ts
export function totalLikes(posts: readonly Post[]): number {
  return posts.reduce((sum, post) => sum + post.likes, 0);
}

/** The average number of likes, rounded to one decimal. 0 for no posts, not NaN. */
export function averageLikes(posts: readonly Post[]): number {
  if (posts.length === 0) return 0;
  return Math.round((totalLikes(posts) / posts.length) * 10) / 10;
}

/** The n most liked posts. On a tie, the newer post comes first. */
export function mostLiked(posts: readonly Post[], n: number): Post[] {
  return [...posts]
    .sort((a, b) => b.likes - a.likes || time(b) - time(a))
    .slice(0, n);
}

/** How many posts were published in each month, as { "2026-09": 4, … }, in UTC. */
export function postsPerMonth(posts: readonly Post[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const post of posts) {
    if (post.publishedAt === null) continue;
    const month = String(post.publishedAt.getUTCMonth() + 1).padStart(2, '0');
    const key = `${post.publishedAt.getUTCFullYear()}-${month}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

const time = (post: Post) => post.publishedAt?.getTime() ?? 0;
```

Small, but each function has one detail that is easy to get wrong: the empty list, the
tie-break, copying before sorting (`[...posts]`, because a new Angular 22 project targets
ES2022 and has no `toSorted`, as
[Class 20](../../Lecture10/Materials/Class20-AngularObservables.md#typed--but-not-validated-lecture-05)
noted), and JavaScript's months that start at 0.

### The tests an assistant typically writes

`src/app/stats/post-stats.ai.spec.ts` is written the way assistants typically write tests:

```ts
const posts: Post[] = [
  { id: '1', userId: '1', title: 'First', body: '', likes: 10, publishedAt: new Date('2026-09-01T10:00:00Z') },
  { id: '2', userId: '1', title: 'Second', body: '', likes: 30, publishedAt: new Date('2026-09-10T10:00:00Z') },
  { id: '3', userId: '2', title: 'Third', body: '', likes: 20, publishedAt: new Date('2026-10-05T10:00:00Z') },
];

describe('post-stats (as an AI wrote the tests)', () => {
  it('should calculate total likes', () => {
    const expected = posts.reduce((sum, p) => sum + p.likes, 0);
    expect(totalLikes(posts)).toBe(expected);
  });

  it('should calculate average likes', () => {
    const result = averageLikes(posts);
    expect(result).toBeDefined();
    expect(typeof result).toBe('number');
  });

  it('should return most liked posts', () => {
    const result = mostLiked(posts, 2);
    expect(result).toBeTruthy();
    expect(result.length).toBeLessThanOrEqual(2);
  });

  it('should group posts per month', () => {
    const result = postsPerMonth(posts);
    expect(Object.keys(result).length).toBeGreaterThan(0);
  });
});
```

It looks fine. Four functions, four tests, all green. Now hold it against the four rules from
section 3:

- **Expected values computed the same way as the code.** The first test copies the `reduce`
  from `totalLikes`. If the code is wrong, the test is wrong in the same way, and they agree.
- **Only the happy path.** Three posts, no empty list, no tie in likes, no post near the edge
  of a month, no unpublished post.
- **"Something came back" checks.** `toBeDefined()` and `typeof … 'number'` pass for `NaN`.
  `toBeTruthy()` and `length <= 2` pass for the two *least* liked posts. "More than zero keys"
  passes for `{ "2026-08": 2, "2026-09": 1 }`.

None of this is the assistant being lazy on purpose. It is asked to write tests that pass, and
the easiest tests that pass are tests that do not commit to an answer.

### The tests we want

`src/app/stats/post-stats.spec.ts`:

```ts
const post = (id: string, likes: number, publishedAt: string | null): Post => ({
  id, userId: '1', title: `Post ${id}`, body: '', likes,
  publishedAt: publishedAt === null ? null : new Date(publishedAt),
});

const posts = [
  post('a', 10, '2026-09-01T10:00:00Z'),
  post('b', 30, '2026-09-10T10:00:00Z'),
  post('c', 20, '2026-10-05T10:00:00Z'),
  post('d', 30, '2026-09-30T23:30:00Z'),   // ties with b, and is newer; late on the last day of September
  post('e', 5, null),                      // never published
];

describe('post-stats', () => {
  it('totalLikes adds them up, and is 0 for no posts', () => {
    expect(totalLikes(posts)).toBe(95);
    expect(totalLikes([])).toBe(0);
  });

  it('averageLikes rounds to one decimal, and is 0 (not NaN) for no posts', () => {
    expect(averageLikes(posts)).toBe(19);
    expect(averageLikes([post('x', 1, null), post('y', 2, null), post('z', 2, null)])).toBe(1.7);
    expect(averageLikes([])).toBe(0);
  });

  it('mostLiked sorts by likes, newest first on a tie, and takes exactly n', () => {
    expect(mostLiked(posts, 3).map((p) => p.id)).toEqual(['d', 'b', 'c']);
    expect(mostLiked(posts, 10).map((p) => p.id)).toEqual(['d', 'b', 'c', 'a', 'e']);
    expect(mostLiked(posts, 0)).toEqual([]);
  });

  it('mostLiked does not reorder the list it was given', () => {
    // A fresh list, NOT the shared `posts`: an earlier test may already have sorted that one
    // (if the code sorts in place), and then this test could not see the change.
    // The first version of this test made exactly that mistake; `npm run mutate` caught it.
    const list = [post('x', 1, null), post('y', 3, null), post('z', 2, null)];
    mostLiked(list, 2);
    expect(list.map((p) => p.id)).toEqual(['x', 'y', 'z']);
  });

  it('postsPerMonth counts in UTC and skips unpublished posts', () => {
    expect(postsPerMonth(posts)).toEqual({ '2026-09': 3, '2026-10': 1 });
  });
});
```

What makes them different:

- **Every expected value is a literal, worked out by hand.** 10 + 30 + 20 + 30 + 5 = 95. 95 / 5
  = 19. (1 + 2 + 2) / 3 = 1.666…, rounded to one decimal, 1.7.
- **The data is chosen to contain the edge cases.** Post `d` ties with `b` and is newer, so the
  tie-break decides the order. It is also published at 23:30 UTC on 30 September, which is
  already 1 October in Skopje (UTC+2): a test of "in UTC". Post `e` is unpublished, so
  `postsPerMonth` must skip it and `mostLiked` must handle a `null` date.
- **The exact result, not its shape.** `toEqual(['d', 'b', 'c'])` instead of "length at most
  3". `toEqual({ '2026-09': 3, '2026-10': 1 })` instead of "some keys".
- **The empty and boundary inputs.** `[]` for the total and the average, `n = 0` and `n` larger
  than the list for `mostLiked`.
- **A property the caller relies on**: `mostLiked` must not reorder the caller's array. That is
  behaviour too: the caller can see it.

### Break the code: mutation testing by hand

How do you **measure** whether a test suite is good? Introduce a bug and see whether a test
fails. A deliberately changed copy of the code is called a **mutant**; a mutant that makes a
test fail is **caught** ("killed"); a mutant that every test lets through has **survived**, and
it is a bug your tests would let into production. Tools such as StrykerJS automate this for
whole projects; exercise 3 does it by hand, with six mutants, one per realistic mistake.

The solution's `scripts/mutate.mjs` (run with `npm run mutate`) does it for you. Each mutant is
a find-and-replace on `post-stats.ts`:

```js
const mutants = [
  ['total starts at 1', 'post.likes, 0)', 'post.likes, 1)'],
  ['average of nothing is NaN', '  if (posts.length === 0) return 0;\n', ''],
  ['sorted the wrong way', 'b.likes - a.likes', 'a.likes - b.likes'],
  ['tie-break forgotten', ' || time(b) - time(a)', ''],
  ['sorts the caller\'s array', '[...posts]', '(posts as Post[])'],
  ['months counted from 0', 'getUTCMonth() + 1', 'getUTCMonth()'],
];
```

For each mutant it writes the changed file, runs `npx ng test --watch=false --include <spec>`
for each of the two spec files, records "caught" or "survived", and finally (in a `finally`, so
even a crash cannot leave a broken file behind) writes the original back. Before it starts, it
checks that both specs pass on the **original** code: a test that fails anyway catches every
mutant and proves nothing.

The result, the same in two runs:

| Mutant | AI tests | Our tests |
|---|---|---|
| total starts at 1 | caught | caught |
| average of nothing is NaN | survived | caught |
| sorted the wrong way | survived | caught |
| tie-break forgotten | survived | caught |
| sorts the caller's array | survived | caught |
| months counted from 0 | survived | caught |
| **Caught** | **1 / 6** | **6 / 6** |

One run takes about two minutes, because every row is a real `ng test`.

Read the AI column carefully. The one mutant it catches, "total starts at 1", is caught only by
luck: the test copied the code's `reduce` *with* its `0`, and the mutant changed the code but
not the test's copy. A mutant that changed the formula in a way the copy shared would have
survived too. Every other test checks a shape, and every shape survives.

### The true story: our tests caught only 5 at first

The first version of `post-stats.spec.ts` did **not** catch all six. "Sorts the caller's array"
survived, although there was a test written for exactly that bug: call `mostLiked`, then
check that the list it was given is still in the same order.

The problem was **which** list. That first version used the **shared** `posts` array, the one
defined at the top of the file and used by every test. Follow what happens with the mutant in
place (the mutant sorts the caller's array instead of a copy):

1. The tests run in order. The earlier test, "mostLiked sorts by likes…", calls
   `mostLiked(posts, 3)`. Under the mutant, that call sorts the shared `posts` **in place**,
   by likes. The test's own checks still pass: the result is right, only the side effect is
   wrong.
2. Then "does not reorder" runs. It receives a `posts` that is **already sorted**. It calls
   `mostLiked` again, which sorts an already-sorted array, and so changes nothing. The order
   before and after the call is the same, and the test passes.

The bug happened, but in a *different* test, one that was not looking for it. The shared
fixture let one test's side effect leak into the next, and the test meant to detect reordering
ended up comparing sorted data with sorted data.

The fix is in the code above: a **fresh array inside the test**, created where it is used, so
nothing that ran before can have touched it. With that change the mutant is caught, and the
score is 6 / 6.

Two lessons:

1. **Shared mutable test data is a trap.** If a test can change it, give each test its own.
   This is the same immutability lesson as in Lecture 06, from the other side.
2. **Mutation testing found a weak test in *our* suite, not only in the assistant's.** That is
   the point of measuring: it is not about who wrote the test, it is about whether the test
   fails when the code is broken.

### Asking AI for tests: a procedure

Assistants are useful for tests, especially for typing out the boring setup. Use them like
this:

1. **Ask.** Give the assistant the file *and* the specification: "on a tie, the newer post
   first", "0 for no posts, not NaN", "in UTC". Ask for concrete expected values and edge
   cases explicitly. It cannot test a rule it was never told.
2. **Read.** For each test, ask two questions. *Where does the expected value come from?* (By
   hand, or copied from the code?) *Would this fail if the code were wrong?* Cross out every
   `toBeDefined`, `toBeTruthy`, `typeof` and "length is at most" check that stands alone.
3. **Break the code.** One small, realistic bug at a time: an off-by-one, a reversed
   comparison, a forgotten special case, a missing copy. Run the tests after each.
4. **See what survives.** Write down every mutant that no test caught. Each one is a missing
   test.
5. **Ask for, or write, the missing tests.** "This mutant survives: [the change]. Write a test
   that fails on it." Then break the code again, and check that the new test really fails.

Step 3 sounds like extra work. It is ten minutes, and it is the only step that tells you
whether the other steps worked.

### Behaviour, not implementation: one test file, two forms

Rule 2 from section 3 says: test what a user can see. The registration tests show why that
pays off. `src/app/registration/registration.behaviour.ts` describes how a registration form
must behave, once, and runs it against **two** implementations: the Signal Forms version and
the reactive-forms version an assistant would write (Class 21). Each spec file is two lines:

```ts
// src/app/legacy/registration-reactive.spec.ts
// The same tests as the Signal Forms version: they describe behaviour, not implementation.
registrationBehaviour('reactive forms', RegistrationReactivePage);
```

Eight tests times two implementations: 16 passing tests. They work for both because they only
use what a user has:

```ts
const input = (label: string) => {
  const labelElement = [...page.querySelectorAll('label')].find((l) => l.textContent?.trim() === label);
  return page.querySelector<HTMLInputElement>(`#${labelElement!.htmlFor}`)!;
};

async function type(label: string, value: string) {
  const field = input(label);
  field.value = value;
  field.dispatchEvent(new Event('input'));
  field.dispatchEvent(new Event('blur'));     // leaving the field marks it as touched
  await settle();
}

const messages = () => [...page.querySelectorAll('.error')].map((e) => e.textContent?.trim());
```

- Fields are found by their **visible label**, the way a person finds them. As a bonus, the
  test fails if a field loses its `<label>`, which is an accessibility bug (section 6).
- Input happens through **DOM events** (`input`, `blur`, `submit`), not by calling methods on
  the component.
- Results are read from **visible text**: the error messages, the `role="status"` welcome.

And a typical test reads like a specification:

```ts
it('compares the two passwords (a cross-field rule)', async () => {
  await fillIn({ Password: 'secret123', 'Confirm password': 'secret124' });
  expect(messages()).toContain('The passwords do not match.');
  await type('Confirm password', 'secret123');
  expect(messages()).not.toContain('The passwords do not match.');
});
```

Nothing in it mentions `FormGroup`, `validators`, `schema` or signals. That is why it survives
a rewrite from one forms API to another, and why it could check that a translation (exercise
1.6) is correct. A test that said "the form group has a `passwordMismatch` error" would have had
to be thrown away with the reactive version.

---

## 6. Accessibility (slide 6)

**Accessibility** (often written **a11y**: a, eleven letters, y) means that people can use the
page whatever way they use a computer: with a keyboard only, with a screen reader that reads
the page aloud, with low vision and the page zoomed to 200%, with colour blindness, with a
tremor that makes a mouse hard to aim. It is also a legal requirement for many public and
commercial sites, and the `CLAUDE.md` that `ng new` generates tells your assistant that the
code "MUST pass all AXE checks" and "MUST follow all WCAG AA minimums". Those two phrases are
what this section explains, and why passing axe is not the same as being accessible.

Exercise 4 uses one small component twice: a newsletter sign-up box, **before** and **after**
an audit. `/accessibility` shows them side by side.

### The "before" box

`src/app/accessibility/signup-before.html`:

```html
<div class="box">
  <div class="title">Stay in the loop</div>
  <img src="/newsletter.svg" width="240" height="120" />
  <h5>One email a week, no spam</h5>
  <p class="faint">We send the best posts of the week, every Monday.</p>

  <input placeholder="Your email" [value]="email()" (input)="email.set($any($event.target).value)" [class.bad]="invalid()" />
  <div class="fake-button" (click)="subscribe()">Subscribe</div>

  @if (subscribed()) {
    <span class="good">✓</span>
  }
  <button class="icon" (click)="email.set('')">
    <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" stroke-width="2" /></svg>
  </button>
  <p>Read our privacy policy <a href="/privacy">here</a>.</p>
</div>
```

With a mouse and good eyes it works. Now try it with the keyboard only (Tab, Shift+Tab,
Enter, Space):

- Tab reaches the input, skips "Subscribe" entirely (a `div` is not focusable), and lands on an
  unnamed button. There is **no way to subscribe** without a mouse.
- A screen reader announces the input as "Your email", until you type a letter; then the
  placeholder is gone, and so is the only hint of what the field is.
- The clear button is announced as just "button". Clear what?
- An invalid email gives a red border. A colour-blind user, or a screen-reader user, gets
  nothing. A valid one gives a green ✓, which a screen reader does not announce at all.
- The links list of a screen reader shows "here". Here what?
- The headings list shows a single `h5`. Where are h1 to h4? The "title" is a `div`.
- The grey text is hard to read for anyone, in sunlight, on a cheap screen.

### Semantic HTML first

Almost every fix is **using the HTML element that already means the thing**. The browser then
supplies focus, keyboard handling and a name for free. `src/app/accessibility/signup-after.html`:

```html
<section class="box" aria-labelledby="signup-title">
  <h2 id="signup-title" class="title">Stay in the loop</h2>
  <img ngSrc="/newsletter.svg" width="240" height="120" alt="" />
  <h3>One email a week, no spam</h3>
  <p class="readable">We send the best posts of the week, every Monday.</p>

  <form (submit)="$event.preventDefault(); subscribe()" novalidate>
    <label for="signup-email">Email</label>
    <input
      id="signup-email"
      type="email"
      autocomplete="email"
      [value]="email()"
      (input)="email.set($any($event.target).value)"
      [class.bad]="invalid()"
      [attr.aria-invalid]="invalid()"
      aria-describedby="signup-email-error"
    />
    <button type="button" class="icon" aria-label="Clear the email field" (click)="email.set('')">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" stroke-width="2" /></svg>
    </button>
    <p id="signup-email-error" class="error">
      @if (invalid()) {
        Enter an email address like name&#64;example.com.
      }
    </p>
    <button type="submit">Subscribe</button>
  </form>

  <p role="status">
    @if (subscribed()) {
      You are subscribed. See you on Monday!
    }
  </p>
  <p><a href="/privacy">Read our privacy policy</a></p>
</section>
```

The comment at the top of the same file lists the ten changes, and each one has a reason:

1. **A real heading (`h2`), and the next one is `h3`, not `h5`.** Screen-reader users jump
   between headings the way you skim bold titles; headings are the page's table of contents,
   and skipped levels make it look like something is missing.
2. **`alt` on the image.** The image only decorates, so `alt=""` tells screen readers to skip
   it. An image that carries information gets a description instead. A missing `alt` makes many
   screen readers read the file name.
3. **A `<label>` for the input.** `for="signup-email"` connects it to the input's `id`. Clicking
   the label focuses the field, and the label is the field's name. A placeholder is not a label:
   it disappears as soon as you type.
4. **A real `<button>` instead of a `<div>` with `(click)`.** A button is in the Tab order and
   is pressed with Enter or Space, with no code. To make the `div` equivalent you would need
   `tabindex="0"`, `role="button"`, and key handlers for Enter *and* Space, and you would still
   miss details. Use the button.
5. **The error is text**, linked to the input with `aria-describedby`, and the input says
   `aria-invalid="true"`. A screen reader reads the error when the field is focused. The red
   border stays, as an extra, not as the only signal.
6. **The success message is announced** with `role="status"`. A **live region** is an element
   whose changes screen readers read out without the user moving there. Note that the `<p>` with
   the role is always in the page; only its content changes. A live region that is itself
   created at the moment of the change is often not announced.
7. **The icon-only button has a name**: `aria-label="Clear the email field"`. The SVG inside is
   `aria-hidden="true"`, so it is not read as an unnamed image.
8. **The link says where it goes.** "Read our privacy policy" makes sense alone, in a list of
   links; "here" does not.
9. **The grey text is dark enough** (see contrast, below).
10. **A `<form>` around it**, so Enter in the field submits too, and the browser's usual form
    behaviour works.

`signup-after` also replaces `src` with `ngSrc`: `NgOptimizedImage` is a performance tool
(section 7), but it requires `width` and `height`, which also stop the page from jumping when
the image arrives.

### ARIA only when HTML is not enough

**ARIA** (Accessible Rich Internet Applications) is a set of attributes that tell assistive
technology what an element is (`role`), what it is called (`aria-label`, `aria-labelledby`), how
it relates to others (`aria-describedby`, `aria-controls`) and what state it is in
(`aria-invalid`, `aria-expanded`, `aria-selected`). It changes what a screen reader *says*. It
changes **nothing** about behaviour: `role="button"` on a `div` does not make it focusable or
make Enter press it.

So the order is:

1. Use the native element: `<button>`, `<a href>`, `<label>`, `<input type="checkbox">`,
   `<select>`, `<dialog>`, headings, lists, `<nav>`, `<main>`.
2. Add ARIA only for what HTML has no element for: a name for an icon button, a live region, a
   link between a field and its error, the state of a custom widget.
3. Build a custom widget (tabs, a combobox, a tree) only when you have to, and then follow the
   WAI-ARIA Authoring Practices for its roles and keys, or use a library that does.

The `signup-after` box uses ARIA in exactly the places in step 2, and nowhere else.

### Angular Aria: accessible building blocks

Step 3 is where hand-written code goes wrong most: a "tabs" component needs the right roles,
arrow-key navigation, focus moving correctly, `aria-selected` kept in sync. The Angular team
publishes **Angular Aria**, the npm package `@angular/aria` (version 22.3.x at the time of
writing, published from the `angular/components` repository). It provides **headless**
directives: they bring the roles, keyboard handling and focus management, and leave the look
entirely to you. Its directives cover accordion, combobox, grid, listbox, menu, tabs, toolbar
and tree, with selectors such as `[ngTabs]`, `[ngTab]`, `[ngTabPanel]`, `[ngMenu]`,
`[ngListbox]` and `[ngCombobox]`.

The solution does not use it (nothing in exercise 4 needs a custom widget). Remember it for the
day an assistant offers you a hand-made dropdown of `div`s: the accessible version already
exists.

### Keyboard testing

The fastest accessibility test needs no tool. Put the mouse away and use the page:

- **Tab** and **Shift+Tab**: can you reach every control? In a sensible order?
- **Can you see where you are?** Every focused element needs a visible focus outline. Removing
  it with `outline: none` and not replacing it is one of the most common accessibility bugs.
- **Enter** on links and buttons, **Space** on buttons and checkboxes, arrow keys in radio
  groups and selects: does each do what a click does?
- **No traps**: can you Tab *out* of everything you Tab into (a dialog, an embedded widget)?
- **After an action**, where is the focus? After closing a dialog it should go back to the
  button that opened it, not to the top of the page.

Exercise 4 starts with exactly this, before any tool. Write down what you could not reach or
could not tell.

### What automated tools can and cannot find

**axe-core** is the open-source engine behind many audit tools, and Lighthouse's
accessibility audit uses it too. Exercise 4 runs it inside Vitest, so an accessibility check
runs with every `ng test`. `src/app/accessibility/accessibility.spec.ts`:

```ts
async function audit(component: Type<unknown>) {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  const result = await axe.run(fixture.nativeElement as HTMLElement, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] },
  });
  return {
    violations: result.violations.map((v) => v.id).sort(),
    incomplete: result.incomplete.map((v) => v.id),
  };
}
```

`runOnly` limits the rules to WCAG A and AA plus axe's best practices. The spec audits each
component **on its own, in jsdom**. The same axe version, with the same `runOnly` tags, was also
run in a **real browser**, on the solution's `/accessibility` page (both boxes inside the page,
under its own headings). The results:

| Box | axe in jsdom (the spec) | axe in a real browser (the page) |
|---|---|---|
| before | `button-name`, `image-alt` | `button-name`, `color-contrast`, `heading-order`, `image-alt` |
| after | none | none |

Two differences, and both are explained by where axe runs:

- **`color-contrast`**: jsdom does not lay out or paint, so axe cannot know which colours end up
  behind which text. It reports the rule as **incomplete** ("could not decide"), and the spec
  asserts exactly that. In the browser it measures the faint text at **2.07:1** and reports a
  violation.
- **`heading-order`**: this rule checks that each heading is at most one level deeper than the
  one before it. The component alone has a single heading, the `h5`, and nothing before it to
  compare with. On the page, the `h5` comes after the page's `h2`, a jump of three levels, so
  the rule fires.

**Two, or four.** Either way, the "before" box has at least eight problems a person finds in two
minutes with a keyboard (ten changes were needed), and both audits miss the same ones. The
spec's comment lists them:

- the `<div (click)>` is meant to be a button, so nobody can reach it with the keyboard. Axe
  sees a `div` with text, which is perfectly valid HTML;
- the placeholder is the only label. Axe **accepts a placeholder as a name**, so the input
  "has a name", although it vanishes as you type;
- the error is only a red border, and the success only a ✓. Axe cannot know what the colour
  or the symbol was supposed to mean;
- "here" does not say where the link goes. It is text, so the link "has a name".

(The spec's comment also lists the heading jump and the faint grey text: those two the tool
*does* find, but only in a real browser, as the table shows.)

This is the general picture, not an accident of this example. Tools are good at **mechanical**
problems: a missing `alt`, a missing name, an invalid ARIA attribute, a contrast ratio, a skipped
heading level. They cannot judge **meaning**: whether a `div` was meant to be a button, whether a
name makes sense, whether a colour carries information. That still needs a person, a keyboard,
and ideally a screen reader (NVDA on Windows and VoiceOver on macOS are free).

So use all three, in this order:

1. **axe in the tests**, so regressions are caught for free on every `ng test`. It sees one
   component at a time and cannot measure contrast.
2. **An audit in the real browser**, for what needs rendering and the whole page: contrast,
   heading order. Lighthouse (DevTools → Lighthouse → Accessibility) uses axe for its
   accessibility audit, so it reports the same kind of problems, the contrast one included.
3. **A keyboard pass**, for what needs judgement.

A perfect audit score means "no mechanical problems found", not "accessible".

### WCAG AA and contrast

**WCAG** (Web Content Accessibility Guidelines) is the W3C standard that laws and companies
refer to. Its criteria come in three levels, A, AA and AAA; **AA** is the usual target, and the
one the generated `CLAUDE.md` asks for.

The criterion people check most is **contrast**: the ratio between the luminance of the text
and of its background, from 1:1 (the same colour) to 21:1 (black on white). For level AA:

- normal text needs at least **4.5:1**;
- large text (roughly 24 px, or about 19 px bold) needs at least **3:1**.

The numbers for the solution's colours, computed with the WCAG formula, on white:

| Colour | Used for | Ratio | AA for normal text |
|---|---|---|---|
| `#b4b4b4` | `.faint` in the "before" box | about **2.1:1** | fails |
| `#555` | `.readable` in the "after" box | about **7.5:1** | passes |
| `#767676` | — | about 4.54:1 | passes, just: the lightest neutral grey that does |
| `#2c5d8f` | the button's background (white text on it) | about 6.8:1 | passes |

`signup.css` says it in its comments:

```css
.faint { color: #b4b4b4; }            /* about 2:1 on white: fails WCAG AA */
.readable { color: #555; }            /* about 7.5:1 on white: passes */
```

DevTools shows the ratio when you inspect a text element's colour, and marks whether it passes
AA. Use it whenever a designer, or an assistant, picks "a subtle grey".

---

## 7. Performance (slide 7)

A page is fast when the browser has little to download before it can show something, and when
each change on the page does little work. Angular 22 gives you a tool for each, and most of them
you have already met. The claims in this section are about **what** gets loaded and **when**;
how many milliseconds that saves depends on the app and the network, and you should measure your
own (DevTools → Network and Performance, or Lighthouse's performance audit) rather than trust a
number from someone else's.

### `@defer`: load part of a page later

Lazy routes (below) split the app by **page**. `@defer` splits **one page**: a part of the
template, and the components it uses, are moved into a separate JavaScript file and loaded only
when needed. Exercise 5 puts a chart at the bottom of a long page. `src/app/defer/defer-page.html`:

```html
<h3>Most liked posts</h3>
@defer (on viewport) {
  <uacs-likes-chart [posts]="posts.value()" />
} @placeholder {
  <p class="chart-placeholder">The chart appears when you scroll here.</p>
} @loading (minimum 300ms) {
  <p role="status">Loading the chart…</p>
} @error {
  <p role="alert" class="error">The chart could not be loaded.</p>
}
```

The four blocks:

- **`@defer (trigger) { … }`** is the content that is loaded later. Every standalone component,
  directive and pipe used only in here goes into a separate chunk.
- **`@placeholder`** is shown until the trigger fires. Its content is loaded with the page, so
  keep it light. With `on viewport`, it is also the element whose visibility is watched.
- **`@loading`** is shown while the chunk downloads. `minimum 300ms` keeps it on screen for at
  least 300 ms once shown, so that a fast network does not make it flash for one frame. There is
  also `after 100ms`, which shows it only if loading takes longer than that.
- **`@error`** is shown if the chunk cannot be loaded (for example, the network went away). It
  uses `role="alert"`, and `@loading` uses `role="status"`, so both are announced (section 6).

The component itself, `src/app/defer/defer-page.ts`, imports `LikesChart` as usual:

```ts
@Component({
  selector: 'uacs-defer-page',
  imports: [LikesChart],
  templateUrl: './defer-page.html',
})
export class DeferPage {
  protected readonly posts = httpResource(() => `${API}/posts`, { parse: parsePosts, defaultValue: [] });
}
```

The compiler sees that `LikesChart` is used **only** inside `@defer` and turns the import into a
dynamic one. If the same component were also used anywhere outside the block, or referenced in
the class's code, it would be bundled normally and the `@defer` would load nothing.

Did it work? `ng build` lists **`likes-chart` as its own lazy chunk** (1.41 kB raw: it is a small
chart, the point is the mechanism). To see it load:

- run `ng serve --configuration production`, open DevTools → Network, filter on JS, and scroll.
  The chunk was downloaded only after real scrolling, in a visible tab;
- in the **development** server, requests for the component appear anyway, because hot module
  replacement (HMR) loads things of its own. The Network tab is misleading there. Use a
  production build to see what users get.

### Triggers

The trigger says **when** to load:

| Trigger | Loads when | Good for |
|---|---|---|
| `on viewport` | the placeholder scrolls into view | content below the fold: charts, comments, maps |
| `on idle` | the browser has nothing else to do | content that is not urgent, but likely needed |
| `on interaction` | the user clicks or presses a key on the placeholder (or a referenced element) | "Show comments", an editor that opens on click |
| `on hover` | the pointer is over the placeholder (or a referenced element) | previews, tooltips with heavy content |
| `on timer(2s)` | after a fixed time | something secondary that may appear later |
| `on immediate` | right after the page renders, without waiting | splitting code, while showing it at once |
| `when condition` | the expression becomes true, for example `when showChart()` | a signal you control |

Without a trigger (`@defer { … }`), the documentation gives `on idle` as the default. You can
also **prefetch**: `@defer (on viewport; prefetch on idle)` downloads the code when the browser
is idle, and shows it when it comes into view, so the user does not wait.

All of these, including a bare `@defer` and `prefetch on idle`, were compiled and rendered in a
temporary test for these notes. Two observations from it explain the solution's test. In
`DeferBlockBehavior.Playthrough` mode (blocks run by themselves), the `on idle`, `on immediate`
and bare blocks rendered on their own, while the `on viewport` block failed with
`ReferenceError: IntersectionObserver is not defined`: jsdom has no `IntersectionObserver`,
which is what `on viewport` uses in the browser. Hence the manual mode.

### Testing a deferred block

`src/app/defer/defer-page.spec.ts` sets `deferBlockBehavior: DeferBlockBehavior.Manual`: the
blocks stay where they are until the test moves them on.

```ts
expect(page.textContent).toContain('The chart appears when you scroll here.');
expect(page.querySelector('uacs-likes-chart')).toBeNull();

const [block] = await fixture.getDeferBlocks();
await block!.render(DeferBlockState.Loading);
expect(page.textContent).toContain('Loading the chart…');

await block!.render(DeferBlockState.Complete);
expect(page.querySelector('figcaption')?.textContent).toContain('The 2 most liked posts');
expect([...page.querySelectorAll('svg rect')].map((r) => r.getAttribute('width'))).toEqual(['300', '36']);
```

- **`fixture.getDeferBlocks()`** returns the `@defer` blocks of the component.
- **`block.render(DeferBlockState.Loading)`**, then `Complete` (and `Placeholder`, `Error`)
  shows that state.

The last line checks real behaviour. The fake server sent likes as text (`'100'` and `'12'`),
`parsePosts` turned them into numbers, and the bars are 300 and 36 pixels wide: 12 / 100 × 300.
If the likes had stayed strings, the widths would be wrong, and the test would say so.

### Lazy routes (Lecture 09)

[Class 18](../../Lecture09/Materials/Class18-Routing.md#6-lazy-loading-slide-8) showed
`loadComponent`. The solution uses it for every page, `src/app/app.routes.ts`:

```ts
{ path: 'defer', loadComponent: () => import('./defer/defer-page').then((m) => m.DeferPage), title: '@defer (5)' },
```

Each page is its own chunk, downloaded the first time the route is visited. A user who opens
`/register` never downloads the accessibility page or the chart. `@defer` inside a lazy route
splits further: the `/defer` page's chunk does not contain the chart either.

### OnPush and zoneless: less work per change

You met these as *correctness* rules in
[Class 16](../../Lecture08/Materials/Class16-Signals.md#7-change-detection-in-2026-slide-9):
in a zoneless, OnPush app, a plain field changed in a callback does not update the page. The
same rules are also a performance feature:

- **Zoneless**: no zone.js, so no library patching every timer and event in the browser, and
  no "check everything" after every callback.
- **OnPush**: a component is re-checked only when one of its signals (or inputs) changes, or an
  event in its own template fires. A page of 50 components where one signal changes re-checks
  the components that read it, not all 50.

Both are the default in Angular 22, so you get them by **not** fighting them: keep state in
signals, and do not add zone.js back or set components to eager change detection to "fix" an
update that does not happen. Section 8 shows what fighting them looks like.

### `track` in `@for`

[Class 15](../../Lecture08/Materials/Class15-ComponentsTemplates.md#for-and-track) made `track`
required. It is also a performance tool: when a list changes, Angular keeps the DOM elements
whose key is still there and creates only the new ones. Track by identity
(`track post.id`, as `likes-chart.html` does), not by position. With `track $index`, sorting a
list makes Angular rewrite every row; with `track post.id`, it only moves them.

The old `*ngFor` had no required `trackBy`, and code written with it usually has none. That is
one of the findings in section 8.

### `NgOptimizedImage`

Images are often the heaviest part of a page. `NgOptimizedImage` (from `@angular/common`)
replaces `src` with `ngSrc`:

```html
<img ngSrc="/newsletter.svg" width="240" height="120" alt="" />
```

According to its type definitions in `node_modules`, the directive:

- **requires `width` and `height`** (or `fill`), and warns if they are set wrongly or would
  distort the image. Known dimensions let the browser reserve the space, so the page does not
  jump when the image arrives;
- **lazy-loads images that are not marked `priority`** by default;
- for the one image marked **`priority`** (the large one at the top, which is usually the
  page's Largest Contentful Paint), sets a high `fetchpriority` and adds a preconnect link;
- can generate `srcset` (several sizes) when you configure an image loader for an image CDN.

The `CLAUDE.md` that `ng new` writes tells your assistant to "Use `NgOptimizedImage` for all
static images". When it writes `<img src>`, that is a review finding.

---

## 8. Reviewing AI code: a checklist (slide 8)

[Class 14](../../Lecture07/Materials/Class14-DevelopingWithAI.md#6-a-working-loop-slide-8)
gave a working loop: spec, small steps, read every change, build, run, test, commit. This slide
turns "read every change" into a **checklist**. A checklist is better than reading with a good
feeling, because the bugs you miss are exactly the ones that do not give you a bad feeling.

1. **Builds without warnings.**
2. **Modern APIs only.**
3. **Real types — no `any`.**
4. **Loading, error and empty states.**
5. **Accessible.**
6. **Tests that fail when the code is broken.**
7. **You can explain every line.**

Exercise 6 applies it to a feature "written by an AI", with problems planted on purpose. The
prompt was *"Add a page that searches posts by title and highlights the match."* The code is
`src/app/ai-feature/post-search.ts`:

```ts
@Component({
  selector: 'uacs-post-search',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './post-search.html',
})
export class PostSearch {
  results: any[] = [];
  loading = false;
  term = '';

  constructor(private http: HttpClient) {}

  search(event: any) {
    this.term = event.target.value;
    this.loading = true;
    this.http.get('http://localhost:3000/posts?title:contains=' + this.term).subscribe((data: any) => {
      this.results = data.sort((a: any, b: any) => (a.likes < b.likes ? 1 : -1));
      this.loading = false;
    });
  }

  highlight(title: string) {
    return title.replace(new RegExp(this.term, 'gi'), (match) => '<mark>' + match + '</mark>');
  }
}
```

and its template, `post-search.html`:

```html
<h2>Search posts</h2>
<input placeholder="Search..." (keyup)="search($event)" />
<div *ngIf="loading">Loading...</div>
<ul>
  <li *ngFor="let post of results">
    <span [innerHTML]="highlight(post.title)"></span> ({{ post.likes }} likes)
  </li>
</ul>
```

Try it before reading on. Twenty-five lines; how many problems do you see?

The model review is in `src/app/ai-feature/REVIEW.md`. Its verdict: **not mergeable**. "It
compiles, and in a quick try it seems to work. But it has three real bugs that a user will hit,
and almost every point of the checklist fails." Here is the checklist, item by item, with its
findings.

### 1. Builds without warnings

It does. `ng build` reports nothing, not even for `*ngIf` and `*ngFor`. That is the first
lesson: **a clean build proves little.** The old APIs still compile in Angular 22, and plain
fields assigned in a callback are valid TypeScript. The build catches wrong types and missing
imports, which is valuable, but every bug below compiles.

Still, make it the first check, and take warnings seriously when they appear: a warning about an
unused import, a budget exceeded, or an `NgOptimizedImage` size mismatch is the build telling you
something you would otherwise find later.

### 2. Modern APIs only

The review lists:

- `standalone: true`: the default, so it is noise (and the generated `CLAUDE.md` says not to
  write it);
- `CommonModule` + `*ngIf` / `*ngFor` instead of `@if` / `@for`. `@for` would also have
  required `track`; this `*ngFor` has no `trackBy`;
- constructor injection instead of `inject()`;
- plain mutable fields instead of signals;
- a manual `subscribe` in a component (Class 20: "avoid `subscribe()` inside components").

Old APIs are not just a matter of style. The fourth and fifth items are the cause of the first
bug.

**Bug 1, seen in the browser: the results are always one keystroke late, and "Loading..."
never goes away.** Type `q`, and nothing appears. Type `u`, and the results for `q` appear,
still under "Loading...". Why: `results` and `loading` are plain fields, changed inside
`subscribe`. The app is zoneless and the component is OnPush, so when the response arrives
nothing tells Angular the view is out of date. The page updates only on the next `keyup`,
because a template event *does* trigger a check, and at that moment it shows whatever the
fields hold: the previous answer, and `loading = true` from the new request.

This is the **same bug** as Lecture 07's legacy movie list
([Class 16](../../Lecture08/Materials/Class16-Signals.md#the-loading-bug-from-lecture-07)),
in a new costume: there the page stayed on "Loading…" forever because no event ever came;
here the next keystroke half-hides it. The fix is the same: state in signals, or better, no
hand-written `subscribe` at all.

### 3. Real types — no `any`

`any` appears five times: `results: any[]`, `event: any`, `data: any`, and `(a: any, b: any)`
in the sort. `any` switches the type checker off, and here it hid a real bug.

**Bug 3, seen in the browser: "most liked first" is not.** The likes come out in this order:

```
93 9 7 64 6 58 5 45
```

json-server stores `likes` as **text** (`"likes": "100"`), exactly as
[Class 20, "Server shape, client shape"](../../Lecture10/Materials/Class20-AngularObservables.md#server-shape-client-shape)
showed. `a.likes < b.likes` on strings compares character by character: `"9"` comes after
`"64"` because `9 > 6`, and `"93"` after `"9"` because it is longer. With `data` typed as `Post[]`
from Lecture 10's `parsePosts`, `likes` would be a number, the sort would be right, and even a
`string` here would have made the compiler complain about `b.likes - a.likes`. The fix is the
client model from Lecture 10, not a `Number(...)` sprinkled into the comparison.

### 4. Loading, error and empty states

Lecture 05's rule: every page that talks to a server has four states, not one. Here:

- **Loading** never ends (bug 1).
- **Error**: there is none. If the server is down, the request fails, nothing handles the
  error, and "Loading..." stays forever.
- **Empty**: a search with no matches shows nothing at all, which looks the same as "still
  loading" or "broken". It should say "No posts found".

And two problems "that will show up later", from the review:

- **A request for every key, with no cancelling.** Typing `computer` sends 8 requests, and on a
  slow network an older answer can arrive last and overwrite the newest. You have seen this
  exact race in Lecture 10's search lab
  ([`Demos/search-lab`](../../Lecture10/Materials/Demos/search-lab)), and its fix:
  `debounceTime` + `switchMap`
  ([Class 20, section 6](../../Lecture10/Materials/Class20-AngularObservables.md#keystrokes--debouncetime--distinctuntilchanged--switchmaprequest)),
  or `debounced()` + `httpResource`.
- **`keyup` is the wrong event.** Pasting with the mouse, dictation and autofill produce no
  `keyup`. `(input)` catches every change.

Also in this group, two things that are not states but come from the same "it works on my
machine" place: the query string is glued together (`'...?title:contains=' + this.term`), so an
`&` in the search splits the query (use `params`, which encodes for you); and
`http://localhost:3000` is hard-coded instead of using the shared `API` constant.

**Bug 2, seen in the browser: typing `(` breaks the page.** The console shows:

```
SyntaxError: Invalid regular expression: /qu(/gi: Unterminated group
```

and the list goes blank. `highlight()` builds a `RegExp` from whatever the user typed, and
`(`, `[`, `*`, `+`, `?` and `\` all mean something in a regular expression. The fix is either
to escape the term before building the expression, or (better) not to use a `RegExp` at all:
find the match with `indexOf` on lower-cased strings and split the title into the part before,
the match, and the part after. That also removes the next problem.

**HTML from strings.** `[innerHTML]` with markup built by concatenation. Angular sanitizes
`innerHTML`, so a `<script>` in a title would not run here. Still, building HTML out of user
input is how XSS bugs are born; Lecture 05 already said "put API text into the page with
`textContent`, never `innerHTML`". With the title split into three parts, the template can
write `{{ before }}<mark>{{ match }}</mark>{{ after }}` and needs no HTML strings.

### 5. Accessible

- The only "label" is a placeholder. It disappears as soon as you type, and it is not a
  reliable name (section 6). Add a `<label>`.
- "Loading..." and the results change silently. A screen-reader user is not told anything
  happened. Put the status in an element with `role="status"` (or `aria-live="polite"`).
- The `<mark>` highlight is fine.

Note that axe would have passed this template: a placeholder counts as a name for it. The
review found these by reading, with section 6's list in mind.

### 6. Tests that fail when the code is broken

The assistant's test, `post-search.spec.ts`:

```ts
describe('PostSearch', () => {
  it('should create', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const fixture = TestBed.createComponent(PostSearch);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
```

It passes. It would also pass if `search()` were empty, if the sort were reversed, or if `(`
crashed the page. Apply the mutation question from section 5 and every mutant survives. The
review lists the tests worth having, each one a behaviour a user can see:

- typing sends **one** request after a pause (`HttpTestingController`);
- the results appear in likes order, **as numbers** (flush likes as text, as the server does);
- a search containing `(` shows results and does not throw;
- an error shows a message;
- no matches shows "No posts found".

Each of the three bugs would have been caught by one of these.

### 7. You can explain every line

The review asks: why `keyup`? Why a `RegExp` built from what the user typed? Why `standalone:
true`? If the answer is "the assistant wrote it", the line is not yours yet. This is the rule
from [Class 14](../../Lecture07/Materials/Class14-DevelopingWithAI.md#you-must-be-able-to-explain-every-line),
and it is the one that catches what the others miss: a line you cannot explain is a line you
cannot debug, and the oral defence of your project will ask about exactly those lines.

### What a good version looks like

The review ends by pointing out that Lecture 10 already has the pieces: its signals search box
(`search-signals.ts`: a signal for the query, `debounced()`, and an `httpResource` with `@if`
branches for every state) and its posts page's `parse: parsePosts`, which gives `Post`s with
numeric likes. "Put the two together, with a `<label>` and a `role="status"`. The result is
about as long as this feature, and it has none of the bugs above."

That is worth noticing. The bad version is not shorter or simpler than the good one. It is just
what comes out when the assistant reaches for the most common Angular code it has seen, which is
old Angular code ([Class 14, section 2](../../Lecture07/Materials/Class14-DevelopingWithAI.md#2-why-ai-writes-old-angular-slide-4)).

### Writing a review

Exercise 6 asks you to write your own `REVIEW.md` for a feature your assistant wrote. Use the
solution's as a model of the format:

- a **verdict** first (mergeable or not, in one sentence);
- the **checklist** as a table, one row per item, with ✔ or ✘ and a short reason;
- then each problem with **what happens**, **why**, and **the fix**;
- and for each, **how you know**: "seen in the browser", "read in the code", "a test failed".
  A bug you saw is stronger than a bug you suspect, so try to see them.

---

## 9. The Web Codegen Scorer (slide 9)

The checklist in section 8 is something you do by hand, one feature at a time. The Angular team
built a tool that does a similar job automatically, for many generated apps at once: the **Web
Codegen Scorer** (npm package `web-codegen-scorer`, repository
<https://github.com/angular/web-codegen-scorer>). Its own description: "a tool for evaluating
the quality of web code generated by Large Language Models (LLMs)".

The idea, in the deck's words: it grades generated code with **build checks, accessibility,
security, and AI reviewers**. You give it a set of prompts and an environment (a framework, a
model, a system prompt), it has the model generate apps, and then it scores them: does the app
build, does it run without errors, what do accessibility and security checks find, and what does
another model think of the code quality. The results can be compared across models and prompts.

It is aimed at people who **build** with LLMs at scale: the Angular team uses this kind of
measurement to decide what to put into the `AGENTS.md` / `CLAUDE.md` rules that `ng new`
generates, and a team can use it to check whether a change to its prompt makes the output better
or worse. You will not need it for your project. It is on the slide because it is **the same
checklist, automated**: build, accessibility, security, a reviewer. Which tells you the
checklist is not a classroom invention; it is what the people who make Angular measure.

Two notes to keep the claims modest. The npm version was 0.0.70 when these notes were written,
an early version number. And as of December 2026 its GitHub repository is marked **archived**
(read-only; checked with the GitHub API). The idea in it does not depend on the tool being
maintained: whatever an AI writes, measure it against a fixed list, automatically where you can.

---

## 10. Common mistakes

1. **Tests that compute the expected value the way the code does.** They agree with every bug
   in the formula. Work the value out by hand and write it as a literal.
2. **`toBeDefined()`, `toBeTruthy()`, `typeof … 'number'` as the only check.** They pass for
   wrong answers; `typeof NaN` is `'number'`. Check the exact value.
3. **Only the happy path.** No empty list, no tie, no boundary, no strange input. The bugs are
   in the cases the test does not have.
4. **Accepting AI-written tests because they are green.** Green on the day they are written is
   the least a test does. Break the code and see whether they turn red.
5. **Shared mutable test data.** One test sorts the shared array in place, and the next test
   starts from sorted data. Create the data a test changes inside that test.
6. **Testing implementation details.** "The component has a `FormGroup` with a
   `passwordMismatch` error" breaks when you rewrite the form. "The page shows 'The passwords
   do not match.'" does not.
7. **A spec that fails on the original code, used to judge mutants.** It "catches" every
   mutant and proves nothing. Make sure the tests pass first.
8. **`await fixture.whenStable()` with an unanswered request.** It waits for open
   `httpResource` and `validateHttp` requests, so the test hangs. Answer the request with
   `HttpTestingController` first.
9. **Expecting `whenStable()` to wait for the end of a submission action.** It does not wait
   for code after an `await` in a Signal Forms submit action; wait briefly, then check.
10. **Fake data in the client's shape.** Flush `likes: '100'`, as the server sends it, or the
    test cannot see a missing parse step.
11. **A `<div (click)>` instead of a `<button>`.** Not focusable, not pressable with the
    keyboard, not announced as a button. `role="button"` alone does not fix it.
12. **A placeholder as the only label.** It vanishes when typing starts, and axe will not
    complain about it. Add a `<label for>`.
13. **Information in colour or symbols only.** A red border, a green ✓. Add text, and connect
    it with `aria-describedby` or a live region.
14. **Adding ARIA instead of using the right element.** ARIA changes what is announced, not
    what works. Native elements first.
15. **Trusting a perfect audit score.** In the solution, axe found 2 problems in jsdom and 4 in
    the browser, of at least 8. Do the keyboard pass too.
16. **"A subtle grey" for body text.** `#b4b4b4` on white is about 2.1:1; AA needs 4.5:1.
    Check the ratio in DevTools.
17. **Using a deferred component outside its `@defer` too.** Then it is bundled with the page,
    and `@defer` saves nothing. Check `ng build`'s lazy chunk list.
18. **Judging `@defer` in the dev server's Network tab.** HMR loads things of its own. Use
    `ng serve --configuration production`.
19. **`track $index` on a list that can be sorted or filtered.** Track the item's identity.
20. **"Fixing" an update that does not happen by adding zone.js or eager change detection.**
    The bug is a plain field changed in a callback. Use signals.
21. **Taking a clean build as proof.** Every bug in the search feature compiled without a
    warning.

---

## 11. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Unit test** | a test of one piece of code, with its dependencies replaced by fakes | `post-stats.spec.ts`; Lecture 05's `check.ts` |
| **Vitest** | the test runner `ng new` sets up in Angular 22 | `ng test` |
| **jsdom** | a browser imitation in JavaScript: a DOM without layout or painting | why contrast and `on viewport` need a real browser |
| **`describe` / `it` / `expect`** | a group of tests / one test / one check | every spec |
| **Matcher** | the check after `expect`: `toBe`, `toEqual`, `toContain`, … | — |
| **`TestBed`** | a small Angular app for one test: providers, `inject`, `createComponent` | every component spec |
| **Fixture** | the handle on a component in a test: `nativeElement`, `whenStable()` | — |
| **`whenStable()`** | waits until Angular has nothing pending, including open resource requests | registration, edit form |
| **`HttpTestingController`** | a fake server: `expectOne`, `flush`, `verify` | `defer-page.spec.ts`, behaviour tests |
| **`RouterTestingHarness`** | a real router in a test; `navigateByUrl` | `post-edit.spec.ts` |
| **Spy** (`vi.spyOn`) | replaces a function, records its calls, can return a chosen value | `window.confirm` |
| **Fixture data / shared fixture** | test data; shared between tests, it can leak changes | the `posts` array |
| **Behaviour test** | uses only what a user can see and do: labels, typing, messages | `registration.behaviour.ts` |
| **Mutation testing** | breaking the code on purpose to see whether the tests notice | `npm run mutate` |
| **Mutant: caught / survived** | a planted bug that a test noticed / that every test let through | the 1/6 vs 6/6 table |
| **Accessibility (a11y)** | usable with a keyboard, a screen reader, low vision, … | exercise 4 |
| **Semantic HTML** | the element that means the thing: `button`, `label`, `h2`, `form` | `signup-after.html` |
| **ARIA** | attributes that describe roles, names and states to assistive technology | `aria-label`, `aria-describedby` |
| **Accessible name** | what a screen reader calls an element | `button-name` violation |
| **Live region** | an element whose changes are announced: `role="status"`, `role="alert"` | the success message |
| **Angular Aria** | `@angular/aria`: headless, accessible directives for tabs, menus, listboxes, … | — |
| **axe-core** | an engine of automated accessibility rules; also behind Lighthouse's audit | `accessibility.spec.ts` |
| **Lighthouse** | the audit panel in Chrome DevTools | exercise 4 |
| **WCAG AA** | the usual accessibility target; contrast 4.5:1 for normal text | `signup.css` |
| **Contrast ratio** | the luminance ratio of text and background, 1:1 to 21:1 | `#b4b4b4` ≈ 2.1:1 |
| **`@defer`** | loads part of a template, and its components, later | `defer-page.html` |
| **Trigger** | when a `@defer` block loads: `on viewport`, `on idle`, `when …` | — |
| **`@placeholder` / `@loading` / `@error`** | what is shown before / during / after a failed load | `defer-page.html` |
| **Prefetch** | download the deferred code early, show it later | `prefetch on idle` |
| **Lazy chunk** | a JavaScript file loaded on demand | `likes-chart`, every route |
| **`DeferBlockBehavior.Manual`** | the test moves `@defer` blocks on with `render(state)` | `defer-page.spec.ts` |
| **`NgOptimizedImage`** | `ngSrc` with required sizes, lazy loading, `priority` | `signup-after.html` |
| **Review checklist** | the seven questions of slide 8 | `REVIEW.md` |
| **Web Codegen Scorer** | the Angular team's tool for grading LLM-generated code | slide 9 |

---

## Further reading

- **Angular: Testing** — overview, components, services, `TestBed` —
  <https://angular.dev/guide/testing>
- **Angular: Testing HTTP requests** — `HttpTestingController` —
  <https://angular.dev/guide/http/testing>
- **Vitest** — the runner and its `expect` API — <https://vitest.dev/>
- **StrykerJS** — mutation testing for JavaScript and TypeScript, automated —
  <https://stryker-mutator.io/>
- **Angular: Deferred loading with `@defer`** — <https://angular.dev/guide/templates/defer>
- **Angular: Image optimization** — `NgOptimizedImage` —
  <https://angular.dev/guide/image-optimization>
- **Angular: Accessibility** — <https://angular.dev/best-practices/a11y>
- **Angular Aria** — the `@angular/aria` package — <https://www.npmjs.com/package/@angular/aria>
- **WCAG 2 quick reference** — every criterion, with techniques —
  <https://www.w3.org/WAI/WCAG22/quickref/>
- **WAI-ARIA Authoring Practices** — roles and keyboard behaviour for custom widgets —
  <https://www.w3.org/WAI/ARIA/apg/>
- **axe-core** — the rules, and what each one checks — <https://github.com/dequelabs/axe-core>
- **Web Codegen Scorer** — <https://github.com/angular/web-codegen-scorer>

To practise, do exercises 3–6 in [Exercises11-Tasks.md](../Exercises/Exercises11-Tasks.md); the
lecture's runnable demos are in [`Demos/`](Demos). To check yourself, try the quiz **"Would
a test catch it?"** in [Quiz/index.html](Quiz/index.html).

---

*Internet Programming · UACS · Lecture 11*
