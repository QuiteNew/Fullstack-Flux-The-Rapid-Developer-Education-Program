# Class 14 — Developing Angular with AI

Companion notes for `Class14-DevelopingWithAI.pptx`. The slides are the outline; this is the
content. Section numbers map to slide numbers.

You are going to use AI tools to write Angular. Almost everyone does, the exams in this course
allow it, and this class is not going to pretend otherwise. What it does is show you **how to
use them well**: why they so often produce Angular that is several years out of date, what
the Angular team has built to fix that, a working routine that keeps you in control, and
where your responsibility starts and ends.

The Angular itself — signals, `input()`, `@for`, `inject()` — is in
[Class 13](Class13-ModernAngular.md). This class assumes it. When the notes say "modern
Angular", they mean what Class 13 teaches.

Everything here was checked on 9 November 2026 with **Angular CLI 22.2.5** and **Node 24.18**.
The rules file and the MCP tool list in sections 3 and 4 are copied from a real project
generated with `ng new`, not from memory. That matters: this is a part of the ecosystem that
changes every few months, and section 2 shows what happens when material falls behind.

**Contents**

1. [AI coding assistants](#1-ai-coding-assistants-slide-3)
2. [Why AI writes old Angular](#2-why-ai-writes-old-angular-slide-4)
3. [Telling the AI how: rules files](#3-telling-the-ai-how-rules-files-slide-5)
4. [MCP: the Model Context Protocol](#4-mcp-the-model-context-protocol-slide-6)
5. [The Angular AI Tutor](#5-the-angular-ai-tutor-slide-7)
6. [A working loop](#6-a-working-loop-slide-8)
7. [Spotting outdated code](#7-spotting-outdated-code-slide-9)
8. [Your responsibilities](#8-your-responsibilities-slide-10)
9. [Common mistakes](#9-common-mistakes)
10. [Vocabulary](#10-vocabulary)

---

## 1. AI coding assistants (slide 3)

All AI coding tools are built on the same thing: a **large language model** (LLM) that reads
text and continues it. What differs is **how much of your project it can see** and **what it
is allowed to do**. The slide lists three kinds, from least to most powerful.

| Kind | What it sees | What it does | You use it for |
| --- | --- | --- | --- |
| **Chat** | only what you paste | answers in text | "explain this error", "what does `computed()` do?" |
| **Autocomplete** | the file you are in, nearby files | suggests the next lines as you type | finishing a line or a small function |
| **Agent** | your whole project, if you let it | reads files, edits them, runs commands | "add a search box to the book list" |

**Chat** is the safest, because nothing happens unless you copy it. It is also the most
tedious: you paste code in, you paste answers back, and the model only knows what you showed
it.

**Autocomplete** is the grey text that appears as you type; `Tab` accepts it. It is fast and
often right for small things, and it is also where outdated code sneaks in most quietly —
you accept a line without reading it, because it *looked* right.

An **agent** runs in a loop: it decides it needs to read a file, reads it, decides to edit
another, edits it, runs `ng build`, reads the error, fixes it, and so on. It can do in two
minutes what would take you an hour. It can also change twenty files you did not ask it to
touch. Most tools today have all three modes in one extension.

### The tools

The slide names a few; there are many more, and the list changes every term:

- **Blackbox AI** — a VS Code extension with a free tier and its own models. Most of you use
  this one.
- **GitHub Copilot** — built into VS Code; free for students through the GitHub Student
  Developer Pack.
- **Gemini CLI**, **Claude Code**, **OpenAI Codex** — agents that run in a terminal (and also
  have editor integrations).
- **Cursor** — a whole editor, a fork of VS Code, built around AI.

This class does not tell you which one to use. The point of the last bullet on the slide —
*the Angular team supports all of them* — is that everything in sections 3 to 5 is
**tool-neutral**: plain Markdown files and an open protocol, not a feature of one product.
Whatever you use, the same rules and the same MCP server work, as long as your tool supports
them (section 3 tells you how to check).

---

## 2. Why AI writes old Angular (slide 4)

Ask any assistant, with no extra instructions, for "an Angular component that shows a list of
books from an API", and you will very often get something like this:

```ts
import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <ul>
      <li *ngFor="let book of books" [ngClass]="{ selected: book.id === selectedId }">
        {{ book.title }}
      </li>
    </ul>
  `,
})
export class BookListComponent implements OnInit {
  @Input() selectedId?: number;
  books: Book[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.http.get<Book[]>('/api/books').subscribe((data) => (this.books = data));
  }
}
```

It compiles. It runs. It shows the books. And almost every line of it is the way Angular was
written in 2020. Section 7 goes through each one; the modern version is at the end of
section 6.

### Where it comes from

A model learns from text that existed **before** it was trained. For Angular, that means ten
years of tutorials, Stack Overflow answers, blog posts and GitHub repositories — and almost
all of it is from before Angular 16 (2023), when signals arrived, and before standalone
components became the default. The model saw `*ngFor` hundreds of thousands of times and
`@for` a few thousand. It writes what it saw most.

Then the framework kept moving. Since v16, Angular has added signals, `input()` and
`output()`, the `@if` / `@for` control flow, `inject()`, zoneless change detection,
`httpResource`, Signal Forms — and in v22 made `OnPush` the default. A model trained in 2025
may know some of this; it will not know what shipped last month.

### The best example: Angular's own AI material

This is not only a problem with random models. Angular's own **AI Tutor** (section 5) is a
76,000-character set of instructions written by the Angular team. When we called it from
the v22.2.5 CLI today, it said it teaches **Angular v20**, and it warns that Signal Forms are
**experimental**. In the very same project, the `AGENTS.md` file that `ng new` generated says:

> Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular
> v22+ …

Two files, both from the Angular team, both shipped by the same CLI, disagreeing about the
same feature. The framework moves faster than even its authors' own AI material. That is
the lesson of this slide in one example: **always check what version something is talking
about.**

### "It works" is not the same as "correct"

The old-style component above *works*, and that is the trap. You run it, the books appear,
you move on. But:

- it uses APIs the documentation now tells you not to use;
- it fights the framework's defaults (`OnPush` and zoneless change detection are built
  around signals, not around assigning to a plain field inside `subscribe`);
- it is longer and harder to read than it needs to be;
- in this course, it is not what was taught, and you will be asked to explain it.

Your job is not to write every line yourself. Your job is to **notice the difference** —
which is why Class 13 spends so much time on what modern Angular looks like.

---

## 3. Telling the AI how: rules files (slide 5)

If the model's defaults are old, the fix is to **tell it what you want, every time**. Doing
that by hand is tiresome, so tools read a **rules file**: a Markdown file in your project
that is added to the start of every request, automatically. You never see it in the chat,
but the model always does.

Different tools look for different file names:

| File | Read by |
| --- | --- |
| `AGENTS.md` | an open convention: Codex, Cursor, VS Code (Copilot), and a growing list of others |
| `CLAUDE.md` | Claude Code |
| `GEMINI.md` | Gemini CLI |
| `.github/copilot-instructions.md` | GitHub Copilot (older convention, still read) |

### `ng new` writes it for you

Since v20, `ng new` asks which AI tool you use and generates the right files. In CLI 22.2.5,
the choices for `--ai-config` are exactly:

```
claude-code, cursor, gemini-cli, none, open-ai-codex, vscode
```

and each one generates:

| Choice | Rules file | MCP config (section 4) |
| --- | --- | --- |
| `claude-code` | `CLAUDE.md` | `.mcp.json` |
| `cursor` | `AGENTS.md` | `.cursor/mcp.json` |
| `gemini-cli` | `.gemini/GEMINI.md` | under `.gemini/` |
| `open-ai-codex` | `AGENTS.md` | under `.codex/` |
| `vscode` | `AGENTS.md` | `.vscode/mcp.json` |

A note about the slide: it mentions `.github/copilot-instructions.md`. That is what v20 and
v21 generated, when there was a separate "copilot" choice. In v22 there is no such choice any
more; Copilot — and Blackbox, and anything else running inside VS Code — falls under
**`vscode`**, which writes `AGENTS.md`. Small change, same idea. (And a small example of
section 2: slides fall behind too.)

So, for this course:

```bash
ng new my-app --ai-config=vscode
```

You can pick more than one if you use more than one tool.

### What is in it

The rules file `ng new` writes is the Angular team's official **best-practices prompt** — the
same text you can read at `angular.dev/assets/context/best-practices.md`, and the same text
the MCP tool `get_best_practices` returns (section 4). It is short, about 3,100 characters,
and you should read the whole thing once. Here are some representative rules, and why each
one is there.

> Always use standalone components over NgModules
>
> Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.

Models learned NgModules first, and then learned `standalone: true` as the "new" way. Both
are now noise: standalone is the default, so writing it adds nothing.

> Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the
> default in Angular v22+.

The same story, one version later. For years, "always add `OnPush`" was good advice, and
models learned it. In v22 it became the default, so the advice flipped. Without this rule,
almost every model would still add it.

> Use `input()` and `output()` functions instead of decorators

> Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`

> Use the `inject()` function instead of constructor injection

These three target exactly the most common outdated habits — the ones in section 2's example.
Rules files are mostly a list of "the model will get this wrong unless told".

> Do NOT import `CommonModule`, import only the directives and pipes the template uses, such
> as `AsyncPipe` or `DatePipe`

`CommonModule` was the old catch-all import that every component needed for `*ngIf` and
`*ngFor`. With built-in control flow, most components need nothing at all.

> Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton
> services (Angular v22+)

A brand-new v22 feature. No model trained before this year has seen it — which is exactly
why it has to be in the rules.

> It MUST pass all AXE checks.
>
> It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA
> attributes.

This one is not about versions at all. **AXE** is a widely used tool that checks a page for
accessibility problems; **WCAG AA** is the accessibility standard most laws refer to. Models
happily produce a `<div (click)>` with no keyboard support and no label. Saying "MUST" in
capitals is not shouting for fun: models do take strong wording more seriously.

Notice the tone of the whole file: short, imperative, specific, with the version that each
rule applies to. That is what works in a rules file. "Write good code" does nothing; "Do NOT
use `ngClass`, use `class` bindings instead" does.

### You can (and should) add your own

`AGENTS.md` is your file. Add the things that are specific to your project or to this
course, for example:

```markdown
## Project rules

- This is a university project. Explain non-obvious code in a short comment.
- Do not add new npm packages without asking first.
- The API base URL is in `src/environments/environment.ts`; never hard-code it.
- Use `httpResource` for loading data, not `subscribe()` in components.
```

Keep it short. A rules file is sent with **every** request, so a 20-page one is slow,
costs more on paid tools, and the important rules get lost in it.

### `llms.txt`

The third bullet on the slide is for when the model needs more than rules — when it needs
the documentation. **`llms.txt`** is a convention: a plain Markdown file at the root of a
documentation site, written for models rather than people. Angular has two:

- `angular.dev/llms.txt` — a short index: what Angular is, and links to the important pages.
- `angular.dev/llms-full.txt` — the documentation itself, in one very large text file.

You will rarely open these yourself. They are what you point a tool at ("read
angular.dev/llms.txt before answering"), and what tools with web access read on their own.

### Does your tool read `AGENTS.md`?

This is the part to check yourself, because tools differ and change. If your tool reads
`AGENTS.md`, the rules are applied automatically, and you need to do nothing more. If it does
not — or you are not sure — there are two easy fixes:

1. Start each new chat with: *"Read AGENTS.md in the project root and follow it for
   everything in this conversation."*
2. Or paste the contents of the file as your first message.

For **Blackbox** specifically: its documentation lists MCP-server support (section 4), but
we could not confirm that it reads `AGENTS.md` on its own. Test it: ask it *"what rules are
you following for this project?"* If the answer does not mention signals and `@for`, use one
of the two fixes above. The same test works for any tool.

---

## 4. MCP: the Model Context Protocol (slide 6)

A rules file gives the model **text**. **MCP** — the **Model Context Protocol** — gives it
**tools**: functions it can call while it works. It is an open standard (originally from
Anthropic, now used by almost every AI tool), so one MCP server works with every assistant
that supports the protocol.

In Lecture 05 terms: an MCP server is a small API, and the AI tool is its client. The
difference from a Web API is the transport — instead of HTTP, the editor usually starts the
server as a **child process** and they talk through its standard input and output, one JSON
message per line.

### The Angular CLI has one

`ng new --ai-config=vscode` wrote this file. Here is `.vscode/mcp.json`, exactly:

```json
{"servers":{"angular-cli":{"command":"npx","args":["-y","@angular/cli","mcp"]}}}
```

Formatted, so you can read it:

```json
{
  "servers": {
    "angular-cli": {
      "command": "npx",
      "args": ["-y", "@angular/cli", "mcp"]
    }
  }
}
```

It says: "there is a server called `angular-cli`; to start it, run
`npx -y @angular/cli mcp`." That command is `ng mcp`. You do not run it yourself; your
editor does, when the AI needs it. This is the slide's last bullet: **configured once**, per
project (this file, committed with the project) or per editor (in your editor's global
settings, so it works in every project).

### What the conversation looks like

The protocol is **JSON-RPC**: every request is a JSON object with an `id`, a `method` and
`params`; every response carries the same `id` and a `result`. You already know everything
needed to read it. Here is the start of a real session with the Angular server (trimmed):

```json
→ {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","clientInfo":{"name":"probe","version":"1.0"},"capabilities":{}}}
← {"jsonrpc":"2.0","id":1,"result":{"serverInfo":{"name":"angular-cli-server","version":"22.2.5"},…}}

→ {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}
← {"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"get_best_practices","description":"…","inputSchema":{…}}, …]}}
```

The AI tool does this at start-up, so it knows which tools exist and what each one is for.
Later, when the model decides it needs one, the tool sends `tools/call` with the tool's
name and arguments, and passes the result back to the model as more text to read.

This is worth understanding for one reason: **the model never runs anything itself.** It
asks; your tool runs it. That is why most tools ask your permission before a tool call, and
why you should read what it is asking for.

### The nine tools

In CLI 22.2.5, `tools/list` returned exactly these nine:

| Tool | What it does |
| --- | --- |
| `get_best_practices` | returns the best-practices prompt (the same text as `AGENTS.md`) |
| `search_documentation` | searches angular.dev, for the version your project uses |
| `list_projects` | lists the applications and libraries in your workspace |
| `run_target` | runs an `angular.json` target: build, test, lint… |
| `devserver_start` | starts `ng serve` in the background |
| `devserver_wait_for_build` | waits for the dev server to finish building, and returns errors |
| `devserver_stop` | stops it |
| `ai_tutor` | turns the assistant into the AI Tutor (section 5) |
| `onpush_zoneless_migration` | plans a migration of older code to `OnPush` and zoneless |

The two most useful ones for you are the first two. `search_documentation` is the direct
answer to section 2: instead of answering from memory, the model can look up the current
documentation. If your tool supports MCP, add *"check the Angular documentation"* to a
question, and watch it call the tool.

The build and dev-server tools let an agent check its own work: write code, start the dev
server, wait for the build, read the errors, fix them. That is the loop of section 6,
automated — useful, but it does not replace you looking at the result.

If you read older articles, you may see tools called `find_examples` and `modernize`. Those
existed in earlier versions and were removed in v22. (Section 2, again.)

### Setting it up

- **VS Code with Copilot** reads `.vscode/mcp.json` directly. Open the file and VS Code
  shows a "Start" link above the server.
- **Other tools** have their own MCP settings — Blackbox lists MCP support in its
  documentation. Add a server with the command `npx` and the arguments
  `-y @angular/cli mcp`; the three values in the file above are all any tool needs.
- **No MCP support?** You lose the tools, not the rules. `AGENTS.md` still works, and you
  can paste documentation links yourself.

---

## 5. The Angular AI Tutor (slide 7)

The **AI Tutor** is not a separate app. It is one of the MCP tools — `ai_tutor` — that,
when called, returns a very long set of instructions (about 76,000 characters, titled
"Modern Angular Tutor"). The assistant reads them and from then on behaves as a tutor
instead of a code generator. To start it, with the MCP server configured, ask your
assistant: *"launch the Angular AI tutor"*.

What those instructions make it do:

- **A guided project.** It builds one application with you from the start — a "Smart
  Recipe Box" — step by step, each step adding one concept.
- **Concept, example, exercise, support.** Each step explains one idea, shows a small
  example, gives you an exercise to do in your own project, and helps you when you are
  stuck.
- **It reads and checks your code.** When you say you are done, it looks at your files and
  tells you what is right and what is not.
- **It does not write your code.** During a lesson it is instructed not to edit your files —
  you type the solution. That is the whole point.
- **Adjustable level.** It asks about your experience at the start, and you can tell it to
  go faster or slower at any time.

The official page is `angular.dev/ai/ai-tutor`.

**Use it with section 2 in mind.** As noted there, the version shipped with CLI 22.2.5 still
says it teaches Angular v20 and calls Signal Forms experimental. Most of what it teaches is
still right — signals, `input()`, control flow, `inject()` have not changed — but when it
says something about a specific version or a "new, experimental" feature, check it against
Class 13 or angular.dev.

When is it worth it? When you want to *learn* a part of Angular you are unsure about, with
someone checking your work. It is slow on purpose. When you need to *build* something, use
the loop in the next section instead.

---

## 6. A working loop (slide 8)

AI tools make it very easy to produce a lot of code quickly. They do not make it easy to
produce code that you understand, that works, and that you can still change next week. The
loop on the slide is how you get both. Here it is on a small, concrete task.

### Step 1: write the spec first

A **spec** (specification) is a few sentences saying what you want, before you ask for any
code. If you cannot write it, you are not ready to ask — the AI will fill in the gaps with
its own guesses.

> **Book list.** Show the books from `GET /api/books` as a list of titles. While loading,
> show "Loading…". If the request fails, show "Could not load books." The book whose id
> matches the `selectedId` input gets the CSS class `selected`. If there are no books, show
> "No books yet."

Notice that it covers the loading, error and empty states — the ones from
[Lecture 05, Class 10, section 10](../../Lecture05/Materials/Class10-WebapiFetch.md#10-errors-states-and-caching-slide-7).
The AI will not add those unless you ask.

### Step 2: ask for small steps

Not "build me a library app". One component, one service, one feature at a time:

> Create a standalone component `BookList` in `src/app/book-list/` that does the following:
> *(paste the spec)*. Use signals, `input()`, `httpResource` and the built-in control flow.
> Do not change any other files.

Small steps mean small diffs, and small diffs are diffs you can actually read. The last
sentence matters with agents: without it, they "helpfully" reorganise things you did not
ask about.

### Step 3: read every change

This is the step people skip, and it is the one that matters. Use your editor's diff view
(VS Code: the **Source Control** panel shows every changed file; click one to see before and
after). Read it like a reviewer:

- Do I understand every line? If not, ask (step 6).
- Is it modern Angular? Check against the table in section 7.
- Did it change files I did not ask about?
- Does it match the spec — all four states?

Suppose the AI comes back with this, despite the prompt:

```ts
export class BookList {
  @Input() selectedId?: number;
  books: Book[] = [];
  constructor(private http: HttpClient) {}
  ngOnInit() { this.http.get<Book[]>('/api/books').subscribe(b => this.books = b); }
}
```

with `*ngFor` in the template. Do not fix it by hand line by line, and do not just accept
it. Tell it what is wrong, specifically:

> This uses `@Input()`, constructor injection, `subscribe()` and `*ngFor`. Rewrite it with
> `input()`, `httpResource`, and `@for`, following AGENTS.md. Do not use `CommonModule`.

If this happens every time, your rules are not being applied — go back to the check at the
end of section 3.

The version you are aiming for looks like this:

```ts
import { Component, input } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Book { id: number; title: string; }

@Component({
  selector: 'app-book-list',
  template: `
    @if (books.isLoading()) {
      <p>Loading…</p>
    } @else if (books.error()) {
      <p>Could not load books.</p>
    } @else {
      <ul>
        @for (book of books.value() ?? []; track book.id) {
          <li [class.selected]="book.id === selectedId()">{{ book.title }}</li>
        } @empty {
          <li>No books yet.</li>
        }
      </ul>
    }
  `,
})
export class BookList {
  readonly selectedId = input<number>();
  protected readonly books = httpResource<Book[]>(() => '/api/books');
}
```

Shorter than the old one, and it does more: all four states from the spec are there. No
`standalone: true`, no `OnPush`, no `CommonModule` — all defaults now. (Class 13 explains
`httpResource` and `@for … track`.)

### Step 4: build, run, test

Reading is not enough; run it.

```bash
ng build      # does it compile? type errors show up here
ng serve      # does it work in the browser? click through every state
ng test       # do the tests pass?
```

`ng build` catches what the AI got wrong about types and imports — a very common failure,
because models invent methods that do not exist. The browser catches what the compiler
cannot: the loading message that never appears, the class that is applied to every row.
For the error state, change the URL to one that does not exist and check that the message
appears. When the build fails, paste the **exact** error into the chat; "it doesn't work"
gives the model nothing to go on.

### Step 5: commit when it works

```bash
git add .
git commit -m "Add BookList component with loading, error and empty states"
```

A commit is a save point. The next AI change might break something — agents are especially
good at breaking something in one place while fixing another. With a commit, you can see
exactly what changed since it last worked (`git diff`), and throw it away if needed
(`git restore .`). Without one, you are trying to remember what the file used to look like.

Commit after every step that works, not at the end of the day.

### Step 6: ask "why?" — then check

When you do not understand a line, ask: *"Why `track book.id`? What happens without it?"*
AI tools are very good at explaining, and this is one of the best ways to use them.

Then **check the answer** in the documentation (or use `search_documentation`). Models
explain wrong things just as confidently as right ones. An explanation that does not match
angular.dev is a sign that the code may be wrong too.

### The loop, in one line

**Spec → small prompt → read the diff → build, run, test → commit → ask why.** Then the
next small step.

---

## 7. Spotting outdated code (slide 9)

The fastest way to review AI-generated Angular is to know what the old patterns **look
like**. You do not need to understand every old API — you need to recognise it and know the
replacement. Class 13 explains each modern form in detail.

| Outdated | Modern (v22) |
| --- | --- |
| `*ngFor="let b of books"` | `@for (b of books(); track b.id) { … }` |
| `*ngIf="loading"` | `@if (loading()) { … } @else { … }` |
| `[ngSwitch]` / `*ngSwitchCase` | `@switch (x) { @case (…) { … } }` |
| `@Input() name!: string;` | `name = input.required<string>();` |
| `@Output() saved = new EventEmitter<Book>();` | `saved = output<Book>();` |
| `@Input()` + `@Output() nameChange` pair | `name = model<string>();` |
| `constructor(private http: HttpClient) {}` | `private http = inject(HttpClient);` |
| `@NgModule({ declarations: [...] })` | standalone components (the default) |
| `standalone: true` | leave it out — it is the default |
| `changeDetection: ChangeDetectionStrategy.OnPush` | leave it out — the default in v22 |
| `imports: [CommonModule]` | import only what the template uses (often nothing) |
| `[ngClass]="{ active: isActive }"` | `[class.active]="isActive()"` |
| `[ngStyle]="{ width: w + 'px' }"` | `[style.width.px]="w()"` |
| `@HostBinding('class.open')` / `@HostListener('click')` | `host: { '[class.open]': 'open()', '(click)': 'toggle()' }` |
| `ngOnChanges` to recompute from inputs | `computed(() => …)` (or `effect()` for side effects) |
| `.subscribe(d => this.data = d)` in a component | `toSignal(obs$)` or `httpResource(() => url)` |
| `@Injectable({ providedIn: 'root' })` on a new service | `@Service()` (new in v22; the old form still works) |

A few notes.

**`subscribe()` is not banned.** It is still the right tool in a service, or for an action
like "save" that happens once when a button is clicked. What the table flags is the pattern
of subscribing in a component just to copy data into a field — that is what `toSignal` and
`httpResource` replace, and they also clean up after themselves, which a forgotten
`subscribe` does not.

**Old code still works.** `*ngFor`, `@Input()` and constructor injection all still compile
in v22. That is exactly why the AI's output "works" (section 2). In this course, the modern
form is expected, and in a mixed file you will be asked why you used two styles.

**Lifecycle hooks are a smell, not an error.** `ngOnInit` loading data, `ngOnChanges`
recomputing a value, `ngOnDestroy` unsubscribing — when you see these in new AI code, ask
whether a signal, `computed()` or a resource does it more simply. Usually it does.

A quick check you can do on any file: search it for `*ng`, `@Input`, `@Output`,
`constructor(`, `NgModule`, `CommonModule`, `ngClass`, `ngStyle`, `@Host`. Every hit is a
question to ask.

---

## 8. Your responsibilities (slide 10)

### You own the code you submit

If an AI wrote it and you submitted it, it is your code. "The AI did that" is not an answer
to "why is this here?" — in this course, at a job interview, or at work. The tool has no
name on the assignment; you do.

### You must be able to explain every line

This is the course policy, and it is simple:

- **AI tools are allowed**, in exercises, projects, and exams.
- **Not understanding is not.** What is graded is **working software** and **your ability
  to explain it**. If you are asked what a line does, why it is there, or what would happen
  if it were removed, you answer — not the tool.

In practice: if there is a line you cannot explain, either learn it (section 6, step 6) or
remove it and see what breaks. Do not submit it hoping no one asks. The fastest way to fail
an oral check is code that is more advanced than your understanding of it.

The vocabulary from Lecture 06 is what makes this possible. When the AI writes
`inject(HttpClient)` you should be able to say "dependency injection — the singleton the
framework creates"; when it writes `computed(() => …)`, "a pure function of other signals".
See the vocabulary sections in
[Class 11](../../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md#10-vocabulary) and
[Class 12](../../Lecture06/Materials/Class12-FunctionalJavaScript.md#10-vocabulary).

### Never paste secrets, keys or private data

Everything you type or paste into an AI tool **leaves your computer** and is processed on
someone else's server. Agents go further: they read files in your project without asking
you each time. So:

- **No API keys, passwords or tokens** in prompts. And if a key is in a file the agent can
  read, assume it has been sent. Better: do not keep real keys in the project at all.
  Remember from
  [Lecture 05, Class 10, section 4](../../Lecture05/Materials/Class10-WebapiFetch.md#4-using-public-apis-slide-5)
  that a secret key in frontend code is public anyway — the moment the page loads.
- **No personal data** — real names, emails, grades, anything about other people. Use
  made-up test data.
- **Be careful with code that is not yours** — an employer's or a client's code usually has
  rules about where it may be sent.

### Free tools may use your code

Free tiers are paid for somehow. Many free AI tools state in their terms that your prompts
and code may be stored and used to improve their models; paid and business plans usually
promise not to. Before you use a tool on anything that matters, find its privacy settings
and its data-use policy — often there is an option to opt out. For course exercises this is
usually fine. For a job, it is a question to ask before you start, not after.

### Verify: the build, the tests, the browser

AI output is a **suggestion**, not a result. It has not been checked until:

1. `ng build` passes, with no errors;
2. `ng test` passes;
3. you have used it in the browser — every state, including the error one.

An agent saying "Done! The feature is complete and working." is not verification. It often
has not run anything, and when it has, it may have checked the wrong thing.

---

## 9. Common mistakes

- [ ] **Accepting autocomplete without reading it** — the fastest way to get `*ngFor` into a
  modern project.
- [ ] **No rules file, or a tool that ignores it** — check that your tool reads `AGENTS.md`
  (section 3); if not, paste it.
- [ ] **One huge prompt** — "build the whole app" produces a large diff nobody can review.
- [ ] **Not reading the diff** — especially the files you did not ask it to change.
- [ ] **"It works" = done** — run `ng build`, `ng test`, and click through the browser.
- [ ] **No commits** — when the next change breaks everything, there is nothing to go back
  to.
- [ ] **"It doesn't work" as a bug report** — paste the exact error message.
- [ ] **Trusting the explanation without checking** — models are wrong with confidence.
- [ ] **Trusting version claims** — even Angular's own AI Tutor says "v20" (section 5).
- [ ] **Mixing old and new styles in one file** — pick the modern one and stay with it.
- [ ] **Pasting an API key or personal data into a chat** — assume it is stored.
- [ ] **Submitting code you cannot explain** — the one mistake the exam policy does not
  forgive.

---

## 10. Vocabulary

| Term | Meaning | Where |
| --- | --- | --- |
| **LLM** | large language model: the model behind every AI tool | section 1 |
| **Chat / autocomplete / agent** | the three ways of using an AI tool, from least to most autonomous | section 1 |
| **Training data** | the text a model learned from; fixed at training time | section 2 |
| **Rules file** | Markdown instructions sent with every request | `AGENTS.md`, `CLAUDE.md` |
| **`AGENTS.md`** | the cross-tool rules-file convention; generated by `ng new --ai-config=vscode` | section 3 |
| **Best-practices prompt** | Angular's official rules text | `get_best_practices` |
| **`llms.txt`** | documentation prepared for models | `angular.dev/llms.txt` |
| **MCP** | Model Context Protocol: a standard way to give an AI tools | section 4 |
| **MCP server** | a program offering tools to an AI client | `ng mcp` |
| **JSON-RPC** | request/response messages in JSON, matched by `id` | `tools/list` |
| **Tool call** | the model asking the client to run a tool | `tools/call` |
| **AI Tutor** | the `ai_tutor` tool; a step-by-step guided course | section 5 |
| **Spec** | a short description of what you want, written before the prompt | section 6 |
| **Diff** | the exact lines a change added and removed | Source Control panel |
| **Commit** | a saved, named state of the project you can return to | `git commit` |

---

## Further reading

- **Develop with AI** — the Angular team's overview of all of this —
  <https://angular.dev/ai/develop-with-ai>
- **Angular CLI MCP server** — setup for each editor, and the current list of tools —
  <https://angular.dev/ai/mcp>
- **Angular AI Tutor** — <https://angular.dev/ai/ai-tutor>
- **Agent Skills** — task-specific instructions for agents —
  <https://angular.dev/ai/agent-skills>, and the source at <https://github.com/angular/skills>
- **Design patterns for AI-powered apps** (building AI *into* an Angular app, a different
  topic) — <https://angular.dev/ai/design-patterns>
- **The best-practices prompt** — <https://angular.dev/assets/context/best-practices.md>
- **`llms.txt`** — <https://angular.dev/llms.txt> and <https://angular.dev/llms-full.txt>
- **Web Codegen Scorer** — the Angular team's tool for measuring how good LLM-generated
  Angular code is (it is how the team tests prompts like the one in `AGENTS.md`) —
  <https://github.com/angular/web-codegen-scorer>
- **Model Context Protocol** — the specification — <https://modelcontextprotocol.io>
- **`AGENTS.md`** — the cross-tool convention — <https://agents.md>

---

*Internet Programming · UACS · Lecture 07*
