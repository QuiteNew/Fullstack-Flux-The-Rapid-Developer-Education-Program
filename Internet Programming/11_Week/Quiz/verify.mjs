// Checks the quiz answers by running the snippets in Node.   Run with: node verify.mjs
//
// "Would a test catch it?" is plain JavaScript, so every snippet runs here exactly as it runs on
// the page. "Which form API is this?" has no runnable snippets (run: false); its answers are
// backed by the solution's build and tests.

import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

// The "without await" question leaves a rejected promise behind on purpose (that is the bug it
// shows). In a browser it appears as "Uncaught (in promise)" in the console; here we ignore it.
process.on("unhandledRejection", () => {});

const here = new URL(".", import.meta.url);
const source = (path) => readFileSync(new URL(path, here), "utf8");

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
        if (q.code === undefined || q.run === false) continue;
        const lines = await context.runSnippet(q.code, q.wait ?? 100, {});
        const printed = lines.join(" ");
        const matching = q.options.filter((option) => option === printed);
        const ok = matching.length === 1 && q.options[q.answer] === printed;
        if (!ok) failures++;
        console.log(ok
            ? `PASS  ${i + 1}. ${printed}`
            : `FAIL  ${i + 1}. printed "${printed}", answer is "${q.options[q.answer]}"`);
    }
}

console.log(failures === 0 ? "\nAll answers verified." : `\n${failures} problem(s).`);
process.exitCode = failures === 0 ? 0 : 1;
