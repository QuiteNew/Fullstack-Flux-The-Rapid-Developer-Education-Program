# Lecture 07 — solutions

An Angular 22 app with the solutions to exercises 2 and 4 of `../Exercises07-Tasks.md`.

```bash
npm install
npm start          # http://localhost:4200
npm test           # Vitest
```

| Route | What it shows |
|---|---|
| `/` | Exercise 2 — `src/app/about-me.ts`, a first component |
| `/legacy` | Exercise 4, before — `src/app/legacy/`, old-style Angular. It compiles without a warning, and then stays on "Loading…" forever. |
| `/modern` | Exercise 4, after — `src/app/modern/`, the same feature in Angular 22: `@Service`, `httpResource`, `input()`/`output()`, signals, `@if`/`@for` |

Created with `ng new lecture07 --ai-config=vscode`, so `AGENTS.md` and `.vscode/mcp.json` are the
files every new project gets — see Class 14.
