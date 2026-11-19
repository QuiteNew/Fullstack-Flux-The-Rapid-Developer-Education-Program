# Internet Programming — Exercises #07

Detailed tasks for the five exercises in `Exercises07.pptx`.

The first Angular lecture: create a project, write a first component, connect your AI assistant
to Angular's own tools — and find out why "the AI wrote it and it compiles" is not the same as
"it works". Keep the notes open: `Class13-ModernAngular.md` and `Class14-DevelopingWithAI.md` in
`Lecture07/Materials`.

**Ground rules**

- **Angular 22** — check with `npx @angular/cli version` (22.2.x or later). It needs **Node
  22.22+ or 24.15+**: check with `node --version`.
- **AI tools are allowed and expected** in this half of the course. You must still understand —
  and be able to explain — every line you hand in.
- **After every change: build and look.** `ng serve` running, the browser open, the developer
  tools (F12) open on the Console.
- The solutions are in [`solution/`](solution/README.md). Try first.

---

## Exercise 1 — Create an Angular Application

### 1.1 — The CLI

```bash
node --version                 # 22.22+ or 24.15+
npm install -g @angular/cli    # or put npx @angular/cli in front of every ng command
ng version
```

### 1.2 — A new project

```bash
ng new first-app
```

Answer the questions. When it asks **which AI tools** you use: Blackbox and Copilot run inside
VS Code, so choose **VS Code** (or whatever matches your tool). Then:

```bash
cd first-app
ng serve
```

and open <http://localhost:4200>.

### 1.3 — Find your way around

Open the project in VS Code and find each of these. For each one, write one sentence: what is it
for?

| File | What it is for |
|---|---|
| `package.json` | |
| `angular.json` | |
| `src/main.ts` | |
| `src/app/app.ts` | |
| `src/app/app.html` | |
| `src/app/app.config.ts` | |
| `src/app/app.routes.ts` | |
| `src/app/app.spec.ts` | |
| `AGENTS.md` | |
| `.vscode/mcp.json` | |

Questions:

1. Search `package.json` for `zone.js`. Is it there? What does that tell you?
2. Is there a file called `app.component.ts`? Why not?
3. Which test runner does the project use? Run `ng test` — how many tests pass?
4. Run `ng build`. How big is the initial bundle, and how much is actually transferred?

---

## Exercise 2 — Your First Component

```bash
ng generate component about-me --inline-template --inline-style
```

1. Make it show your name and today's date: `Hello, I'm Ana` / `Today is Monday, 9 November 2026.`
   Format the date with the `date` pipe — remember to add `DatePipe` to the component's
   `imports`.
2. Make the name an **input** with a default value: `readonly name = input('Ana');`
3. Show the component in the root: replace the contents of `app.html` with
   `<app-about-me name="your name" />` (and add `AboutMe` to the root component's `imports`).
4. Break it on purpose: misspell a property in the template. What does `ng serve` say, and
   where?

---

## Exercise 3 — Connect Your AI Assistant

Angular gives AI tools two things: **rules** (`AGENTS.md`, the official best practices) and
**tools** (the Angular CLI's MCP server, configured in `.vscode/mcp.json`).

1. **Rules.** Read `AGENTS.md` in your project. Pick three rules and explain *why* each one
   exists — what would go wrong without it?
2. **Does your tool read them?** Ask your assistant: *"What rules are you following for this
   project?"* If it does not mention `AGENTS.md`, it is not reading it — from now on, start
   your conversations with *"Follow the rules in AGENTS.md"*, or paste the file in.
3. **MCP.** Connect your assistant to the Angular MCP server — the project's `.vscode/mcp.json`
   already describes it (`npx -y @angular/cli mcp`). In Blackbox, use its MCP servers settings;
   in VS Code's own chat, open `.vscode/mcp.json` and start the server. Then ask the assistant
   to *use the Angular MCP server to get Angular's best practices*. Did it call
   `get_best_practices`? How can you tell?
4. Ask the assistant which version of Angular your project uses. Is the answer right? Check
   `package.json`.

---

## Exercise 4 — Modernize Legacy Code

The folder [`legacy/`](legacy) holds a small movie list written the way most Angular code — and
most AI answers — looked before signals: `*ngFor`, `@Input()` and `@Output()` with an
`EventEmitter`, a service with constructor injection, and a `subscribe()` in `ngOnInit`.

### 4.1 — Run it

1. Copy `legacy/movies.json` into your project's `public/` folder, `legacy/movie.ts` into
   `src/app/`, and the `legacy/legacy/` folder into `src/app/legacy/`.
2. Add `provideHttpClient()` to the providers in `app.config.ts`.
3. Show `<app-legacy-movie-list />` in the root component.
4. Run `ng serve`. Does it compile? Are there warnings? **What does the page show?** Is there
   an error in the console? Look at the Network tab — did the request for `movies.json`
   succeed?

Explain what you see before you read the hints.

### 4.2 — Without rules

In a **new chat, without** the rules, ask your assistant to *"fix this component"*. Read its
answer carefully. Did it fix the actual problem? Did it modernize anything, or add more old
code?

### 4.3 — With rules

In a new chat, give it `AGENTS.md` (or the MCP best practices) first, then ask it to
*modernize the three files for Angular 22*. Compare the two answers.

### 4.4 — Check the result yourself

Whatever the AI gave you, check it against this list:

- [ ] `@for` / `@if` instead of `*ngFor` / `*ngIf` — and no `CommonModule` import
- [ ] `input()` / `output()` instead of `@Input()` / `@Output()` and `EventEmitter`
- [ ] `inject()` instead of constructor injection
- [ ] state in **signals**; derived values in `computed()`
- [ ] the data loaded with `httpResource` (or `toSignal`) — no `subscribe()` in the component
- [ ] `[class.selected]` instead of `[ngClass]`
- [ ] the card is a `<button>` (or at least keyboard-accessible) — it is clickable
- [ ] it builds, the list appears, and selecting a movie works

Then compare with [`solution/src/app/modern`](solution/src/app/modern).

---

## Exercise 5 — The AI Tutor *(homework)*

Angular's MCP server includes an **AI tutor** that guides you through building an app step by
step, and checks your own code instead of writing it for you
(<https://angular.dev/ai/ai-tutor>).

1. With the MCP server connected (exercise 3), ask your assistant to *start the Angular AI
   tutor*.
2. Complete the first modules.
3. Keep a short log: what it asked you to do, what you got wrong, what you learned.
4. **Keep your eyes open:** the tutor says which version of Angular it teaches. Is that the
   version you have? Does everything it says about "experimental" features match the Angular 22
   documentation? Write down anything that does not.

---

## Hints

<details>
<summary><strong>Exercise 1</strong></summary>

- There is no `zone.js`: new Angular apps have been **zoneless** since v21. Angular does not
  watch every timer and every request any more — it updates the page when **signals** change,
  or when an event in a template fires.
- No `app.component.ts`: the 2025 style guide drops the type from file names — the root
  component is `app.ts`, its class is `App`.
- Vitest, 2 tests. `ng build` on a fresh project: about 217 kB, about 60 kB transferred.

</details>

<details>
<summary><strong>Exercise 2</strong></summary>

- The solution is [`solution/src/app/about-me.ts`](solution/src/app/about-me.ts).
- Template errors are compile errors: `ng serve` prints the file, the line and the property
  name, and the browser shows an overlay. That is strict template checking at work.

</details>

<details>
<summary><strong>Exercise 3</strong></summary>

- Rules worth explaining: "Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush`
  explicitly" (it is already the default in v22 — models trained on older code keep adding
  it); "Use native control flow" (models still write `*ngFor`); "It MUST pass all AXE checks"
  (models forget accessibility unless told).
- An assistant that called an MCP tool usually shows the call — "Ran `get_best_practices`" —
  in the chat. If it answered from memory, the answer will not mention Angular 22 specifics
  such as `@Service`.

</details>

<details>
<summary><strong>Exercise 4</strong></summary>

- **4.1:** it compiles without a single warning, the request for `movies.json` succeeds — and
  the page shows "Loading…" forever. No error anywhere.
- **Why:** the app is zoneless. `subscribe()` sets `this.movies` and `this.loading` — plain
  fields — inside an HTTP callback, and nothing tells Angular that anything changed. In the
  old, zone.js-based Angular, zone.js noticed every finished request and refreshed the page
  automatically; that is the code the AI learned from.
- Switching the component back to the old change detection (`ChangeDetectionStrategy.Eager`)
  does **not** help — there is still nothing to trigger it.
- **The patch:** inject `ChangeDetectorRef` and call `markForCheck()` after setting the fields.
  It works — but it is a patch on an old design.
- **The fix:** keep the state in signals. A signal tells Angular when it changes; that is the
  whole point of signals. `httpResource` gives you the data, the loading state and the error
  as signals, with no `subscribe()` at all. See the solution.
- **4.2:** watch for "fixes" such as `markForCheck()`, `setTimeout`, or adding zone.js back. They
  make the symptom go away and keep the old design. Compare what your assistant suggests with
  and without the rules.

</details>

<details>
<summary><strong>Exercise 5</strong></summary>

- At the time of writing (Angular 22.2.5), the tutor's own instructions still say it teaches
  **Angular v20**, and still warn that **Signal Forms are experimental** — while Angular 22 made
  them part of the public API, and your project's own `AGENTS.md` says so. Even the Angular
  team's AI material lags behind the framework. Always check the version.

</details>
