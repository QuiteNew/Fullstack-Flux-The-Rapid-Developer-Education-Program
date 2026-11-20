// Quiz data — "What's the value?": signals, computed and linkedSignal.
//
// Each snippet uses Angular's real signal functions. The page cannot run them (it does not load
// Angular), so `run: false` — but `node verify.mjs` runs every one with @angular/core and checks
// that the marked answer is exactly what it prints.

registerQuiz({
    id: "signals",
    title: "What's the value?",
    description: "signal, computed and linkedSignal. Every answer is checked against real Angular.",
    ordered: true,
    questions: [
        {
            question: "Warm-up. What is printed?",
            code: `const count = signal(1);
count.set(5);
count.update((n) => n * 2);
console.log(count());`,
            run: false, verifyWith: "angular",
            options: ["10", "5", "2", "1"],
            answer: 0,
            comment: "set() replaces the value; update() computes the new value from the old one.",
        },
        {
            question: "Forgot the parentheses?",
            code: `const count = signal(1);
console.log(typeof count, typeof count());`,
            run: false, verifyWith: "angular",
            options: ["function number", "number number", "object number", "function function"],
            answer: 0,
            comment: "A signal is a function: calling it reads the value. In a template, {{ count }} without () shows [Signal (count): 1] — and the compiler warns you (NG8109).",
        },
        {
            question: "How many times does the computed function run?",
            code: `const price = signal(10);
let runs = 0;
const withTax = computed(() => { runs++; return price() * 1.18; });
console.log(runs);
withTax(); withTax(); withTax();
console.log(runs);`,
            run: false, verifyWith: "angular",
            options: ["0 1", "1 1", "1 4", "0 3"],
            answer: 0,
            comment: "computed is lazy — nothing runs until someone reads it — and memoized: it runs again only when price changes.",
        },
        {
            question: "Setting the same value again. Does computed run?",
            code: `const price = signal(10);
let runs = 0;
const withTax = computed(() => { runs++; return price() * 1.18; });
withTax();
price.set(10);
withTax();
price.set(20);
withTax();
console.log(runs);`,
            run: false, verifyWith: "angular",
            options: ["2", "3", "1", "4"],
            answer: 0,
            comment: "set(10) when the value is already 10 is not a change. Signals compare the old and new value (with Object.is).",
        },
        {
            question: "This is from Lecture 07's Hello component. What is printed?",
            code: `const names = ["Wekoslav", "Weko"];
const index = signal(0);
const name = signal(names[index()]);
index.set(1);
console.log(name());`,
            run: false, verifyWith: "angular",
            options: ["Wekoslav", "Weko", "undefined", "an error"],
            answer: 0,
            comment: "signal(names[index()]) reads index once, when it is created — it is just a starting value. It does not follow index. That is what computed() is for.",
        },
        {
            question: "The same, with computed. What is printed now?",
            code: `const names = ["Wekoslav", "Weko"];
const index = signal(0);
const name = computed(() => names[index()]);
index.set(1);
console.log(name());`,
            run: false, verifyWith: "angular",
            options: ["Weko", "Wekoslav", "undefined", "an error"],
            answer: 0,
            comment: "computed() re-reads index whenever it changes. No need to set name by hand — and no way to forget to.",
        },
        {
            question: "push() into a signal's array. What is printed?",
            code: `const list = signal([1, 2]);
const size = computed(() => list().length);
console.log(size());
list().push(3);
list.set(list());
console.log(list().length, size());`,
            run: false, verifyWith: "angular",
            options: ["2 3 2", "2 3 3", "2 2 2", "3 3 3"],
            answer: 0,
            comment: "The array changed, but list.set(list()) sets the same array — the same reference — so as far as the signal knows, nothing changed. size() stays 2. The page would not update either.",
        },
        {
            question: "And with an immutable update?",
            code: `const list = signal([1, 2]);
const size = computed(() => list().length);
console.log(size());
list.update((old) => [...old, 3]);
console.log(list().length, size());`,
            run: false, verifyWith: "angular",
            options: ["2 3 3", "2 3 2", "2 2 2", "3 3 3"],
            answer: 0,
            comment: "A new array is a new reference — the signal notices, and size() recomputes. (Lecture 06: immutable updates.)",
        },
        {
            question: "computed from computed. What is printed?",
            code: `const price = signal(100);
const quantity = signal(2);
const total = computed(() => price() * quantity());
const label = computed(() => \`\${quantity()} × \${price()} = \${total()}\`);
quantity.set(3);
console.log(label());`,
            run: false, verifyWith: "angular",
            options: ["3 × 100 = 300", "2 × 100 = 200", "3 × 100 = 200", "an error"],
            answer: 0,
            comment: "Computed signals can read other computed signals. Angular keeps the whole graph up to date.",
        },
        {
            question: "linkedSignal: what happens when the source changes?",
            code: `const options = signal(["small", "medium", "large"]);
const chosen = linkedSignal(() => options()[0]);
chosen.set("large");
console.log(chosen());
options.set(["S", "M"]);
console.log(chosen());`,
            run: false, verifyWith: "angular",
            options: ["large S", "large large", "small S", "large M"],
            answer: 0,
            comment: "Like computed, but writable: you can set it — and when its source changes, it resets. A selection that follows a list.",
        },
        {
            question: "Can the outside change a read-only signal?",
            code: `const count = signal(0);
const readOnly = count.asReadonly();
console.log(typeof readOnly.set);
count.set(5);
console.log(readOnly());`,
            run: false, verifyWith: "angular",
            options: ["undefined 5", "function 5", "undefined 0", "function 0"],
            answer: 0,
            comment: "asReadonly() has no set or update — but it still shows the latest value. A service can keep the writable signal private and expose only this (Lecture 09).",
        },
        {
            question: "untracked: what does total depend on?",
            code: `const a = signal(1);
const b = signal(10);
const total = computed(() => a() + untracked(b));
console.log(total());
b.set(20);
console.log(total());
a.set(2);
console.log(total());`,
            run: false, verifyWith: "angular",
            options: ["11 11 22", "11 21 22", "11 11 12", "11 21 21"],
            answer: 0,
            comment: "untracked(b) reads b without making it a dependency. Changing b alone does not recompute total; changing a does — and then it reads the current b.",
        },
    ],
});
