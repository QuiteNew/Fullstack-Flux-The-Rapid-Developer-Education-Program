// Checks the quiz answers by running the snippets in Node.
// Run with: node verify.mjs
//
// Questions marked `verifyWith: "angular"` use Angular's Injector, inject()… They run here with
// the real @angular/core from the solution app — so do `npm install` in ../../Exercises/solution
// first. (The page itself does not load Angular, which is why those questions say `run: false`.)

import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const here = new URL(".", import.meta.url);
const source = (path) => readFileSync(new URL(path, here), "utf8");

const solution = new URL("../../Exercises/solution/package.json", here);
const angularEntry = createRequire(solution).resolve("@angular/core");
await import(pathToFileURL(createRequire(solution).resolve("@angular/compiler")).href);   // DI needs the JIT compiler in Node
const angular = await import(pathToFileURL(angularEntry).href);
const { Injector, InjectionToken, inject, runInInjectionContext, signal, computed } = angular;
const angularGlobals = { Injector, InjectionToken, inject, runInInjectionContext, signal, computed };

const context = vm.createContext({ setTimeout, queueMicrotask, URLSearchParams, document: { addEventListener() {} } });
vm.runInContext(source("quiz.js"), context);
for (const file of readdirSync(new URL("quizzes/", here)).filter((name) => name.endsWith(".js"))) {
    vm.runInContext(source(`quizzes/${file}`), context, { filename: file });
}

const problems = vm.runInContext("quizProblems", context);
for (const problem of problems) console.log(`BROKEN  ${problem}`);

let failures = problems.length;
for (const quiz of vm.runInContext("quizzes", context)) {
    console.log(`\n${quiz.title}`);
    for (const [i, q] of quiz.questions.entries()) {
        const withAngular = q.verifyWith === "angular";
        if (q.code === undefined || (q.run === false && !withAngular)) continue;
        const lines = await context.runSnippet(q.code, 100, withAngular ? angularGlobals : {});
        const printed = lines.join(" ");
        const matching = q.options.filter((option) => option === printed);
        const ok = matching.length === 1 && q.options[q.answer] === printed;
        if (!ok) failures++;
        console.log(ok
            ? `PASS  ${i + 1}. ${printed}`
            : `FAIL  ${i + 1}. printed "${printed}", answer is "${q.options[q.answer]}"`
                + (matching.length > 1 ? " (several options match)" : ""));
    }
}

console.log(failures === 0 ? "\nAll answers verified." : `\n${failures} problem(s).`);
process.exitCode = failures === 0 ? 0 : 1;
