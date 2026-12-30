// Quiz data — "Would a test catch it?": each snippet has a bug and a test. Does the test notice?
//
// Every snippet is plain JavaScript and runs right here ("Run it"); `node verify.mjs` runs them
// all and checks each answer. "test passes" means the bug got through; "test fails" means it
// was caught. This is mutation testing (Class 22) one bug at a time.

registerQuiz({
    id: "would-a-test-catch-it",
    title: "Would a test catch it?",
    description: "A bug and a test, side by side. Does the test notice? Every answer is checked by running it.",
    ordered: true,
    questions: [
        {
            question: "The bug: the average of an empty list is NaN. Does this test catch it?",
            code: `function average(xs) {
    return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// the test
console.log(average([2, 4]) === 3 ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "The test only tries the happy path. The bug lives in the case nobody tried: an empty list. Edge cases are where the bugs are.",
        },
        {
            question: "Same bug. This test checks that the result is a number. Caught?",
            code: `function average(xs) {
    return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// the test
console.log(typeof average([]) === "number" ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "typeof NaN is \"number\". A test that checks the type, or that something came back (toBeDefined, toBeTruthy), passes for almost any wrong answer.",
        },
        {
            question: "Same bug. This test states the expected value. Caught?",
            code: `function average(xs) {
    return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// the test
console.log(average([]) === 0 ? "test passes" : "test fails");`,
            options: ["test fails", "test passes"],
            answer: 0,
            comment: "A concrete expected value, worked out by a person, catches it. NaN === 0 is false (and NaN === NaN is false too).",
        },
        {
            question: "The bug: rounds down instead of to the nearest. The test was written by copying the code. Caught?",
            code: `function rounded(x) {
    return Math.floor(x * 10) / 10;        // should be Math.round
}

// the test: the expected value is computed the same way as the code
const expected = Math.floor(1.66 * 10) / 10;
console.log(rounded(1.66) === expected ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "An expected value computed the same way as the code agrees with every bug in it. Work expected values out by hand: 1.66 rounds to 1.7.",
        },
        {
            question: "The bug: sorted the wrong way (least liked first). The test checks the length. Caught?",
            code: `function mostLiked(posts, n) {
    return [...posts].sort((a, b) => a.likes - b.likes).slice(0, n);   // should be b - a
}

// the test
const posts = [{ likes: 5 }, { likes: 50 }, { likes: 20 }];
console.log(mostLiked(posts, 2).length === 2 ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "Right count, wrong posts. The length is a property any wrong answer can have.",
        },
        {
            question: "Same bug. Now the test checks which post comes first. Caught?",
            code: `function mostLiked(posts, n) {
    return [...posts].sort((a, b) => a.likes - b.likes).slice(0, n);   // should be b - a
}

// the test
const posts = [{ likes: 5 }, { likes: 50 }, { likes: 20 }];
console.log(mostLiked(posts, 2)[0].likes === 50 ? "test passes" : "test fails");`,
            options: ["test fails", "test passes"],
            answer: 0,
            comment: "It checks the behaviour a caller cares about: the most liked post is first.",
        },
        {
            question: "The bug: the function sorts the caller's array. Two tests share one list. Does the second test catch it?",
            code: `function mostLiked(posts, n) {
    return posts.sort((a, b) => b.likes - a.likes).slice(0, n);   // sorts IN PLACE
}

const posts = [{ id: "a", likes: 5 }, { id: "b", likes: 50 }, { id: "c", likes: 20 }];

// test 1
mostLiked(posts, 2);

// test 2: "does not reorder the list it was given"
const before = posts.map((p) => p.id).join();
mostLiked(posts, 2);
console.log(posts.map((p) => p.id).join() === before ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "Test 1 already sorted the shared list, so test 2 starts from sorted data and sees no change. This exact mistake was in the solution's first version; the mutation script found it. Give each test its own fresh data.",
        },
        {
            question: "The bug: months counted from 0 (getUTCMonth without + 1). Caught?",
            code: `function monthKey(date) {
    return date.getUTCFullYear() + "-" + String(date.getUTCMonth()).padStart(2, "0");   // forgot + 1
}

// the test
console.log(monthKey(new Date("2026-09-15T10:00:00Z")) === "2026-09" ? "test passes" : "test fails");`,
            options: ["test fails", "test passes"],
            answer: 0,
            comment: "A real date and a hand-written expected key catch it: getUTCMonth() is 8 in September.",
        },
        {
            question: "The bug: the function throws. The test calls it without await. What does the test say?",
            code: `async function load() {
    throw new Error("server down");
}

// the test
try {
    load();                          // no await
    console.log("test passes");
} catch {
    console.log("test fails");
}`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "An async function never throws at the call; it returns a rejected promise. Without await, the try/catch sees nothing. In Vitest: await the call, or use await expect(load()).rejects.toThrow().",
        },
        {
            question: "The bug: the search crashes on \"(\". The test searches for a normal word. Caught?",
            code: `function highlight(title, term) {
    return title.replace(new RegExp(term, "gi"), (m) => "[" + m + "]");
}

// the test
console.log(highlight("Signal Forms", "form") === "Signal [Form]s" ? "test passes" : "test fails");`,
            options: ["test passes", "test fails"],
            answer: 0,
            comment: "This is exercise 6's AI feature: typing ( throws \"Invalid regular expression\". Inputs a user can type are inputs a test should try, especially characters that mean something somewhere.",
        },
    ],
});
