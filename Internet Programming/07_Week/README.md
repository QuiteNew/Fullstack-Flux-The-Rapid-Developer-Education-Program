# Lecture 07

The start of the second half of the course: **Angular 22**, built with an AI assistant at your
side. The AI can write a lot of the code. Your job is to know what modern Angular looks like,
to notice when the AI gives you something old or wrong, and to be able to explain every line
you hand in.

## Materials

| File | What it is |
|---|---|
| [Class13-ModernAngular.pptx](Materials/Class13-ModernAngular.pptx) | Slides — modern Angular |
| [Class13-ModernAngular.md](Materials/Class13-ModernAngular.md) | **Companion notes** — why frameworks, Angular in 2026, setting up, the project, components |
| [Class14-DevelopingWithAI.pptx](Materials/Class14-DevelopingWithAI.pptx) | Slides — developing Angular with AI |
| [Class14-DevelopingWithAI.md](Materials/Class14-DevelopingWithAI.md) | **Companion notes** — rules files, the Angular MCP server, the AI tutor, a working loop, spotting outdated code |
| [Exercises07.pptx](Materials/Exercises07.pptx) | Slides — the exercise list |
| [Quiz/](Materials/Quiz/index.html) | **Old or modern?** — 15 snippets of the Angular AI tools still write; pick the Angular 22 way |

Everything in the notes was checked against a project created with Angular CLI 22.2.5 on Node 24.

## Exercises

- [`Exercises/Exercises07-Tasks.md`](Exercises/Exercises07-Tasks.md) — the five exercises in
  detail, with hints
  1. create an Angular 22 application and find your way around it
  2. a first component
  3. connect your AI assistant to Angular's rules and MCP server
  4. modernize legacy code — with and without the rules
  5. the Angular AI tutor (homework)
- [`Exercises/legacy/`](Exercises/legacy) — the old-style code for exercise 4. It compiles in
  Angular 22 without a warning — and then shows "Loading…" forever. Find out why.
- [`Exercises/solution/`](Exercises/solution/README.md) — an Angular 22 app with the solutions:
  `/` is exercise 2, `/legacy` and `/modern` are exercise 4 before and after.

```bash
cd Exercises/solution
npm install
npm start
```

## What you need

- **Node.js 22.22+ or 24.15+** — `node --version`
- **Angular CLI 22** — `npm install -g @angular/cli`, then `ng version`
- **VS Code** with the Angular Language Service extension (the project recommends it)
- **An AI assistant** — Blackbox, GitHub Copilot, Gemini CLI, Claude Code, Cursor… Free options
  are fine. Use whichever you like; the course does not depend on one tool.

## Topics covered

**Class 13** — why a frontend framework · React, Vue, Svelte and Angular · Angular in 2026:
v22, yearly releases, standalone, signals, zoneless, OnPush by default, control flow, Vitest ·
installing and `ng new` · the files of a new project · components: class, template, styles,
`@Component` · the lifecycle · the old Angular you will still meet

**Class 14** — chat, autocomplete and agents · why AI writes outdated Angular · rules files
(`AGENTS.md`) and the official best practices · the Model Context Protocol and the Angular CLI
MCP server · the AI tutor · a working loop: spec, small steps, read, build, test, commit ·
spotting outdated code · your responsibilities

## Builds on earlier lectures

- Components are classes with a decorator — [Lecture 06, Class 11](../Lecture06/Materials/Class11-ObjectOrientedJavaScript.md)
  and [Lecture 04, Class 08](../Lecture04/Materials/Class08-AdvancedTypeScript.md)
- Angular renders from state for you — what [Lecture 06's demo 5](../Lecture06/Materials/Demos/05-state-and-render.html)
  did by hand
- The "Loading…" bug in exercise 4 is the event loop and async code from
  [Lecture 05](../Lecture05/README.md): the data arrives in a callback, and nothing tells the
  page to redraw
- An API key in front-end code is public — [Lecture 05, Class 10](../Lecture05/Materials/Class10-WebapiFetch.md)
  — and so is anything you paste into an AI tool
