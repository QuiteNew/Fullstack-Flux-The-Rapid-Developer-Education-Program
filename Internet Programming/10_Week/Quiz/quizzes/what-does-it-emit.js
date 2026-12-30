// Quiz data — "What does it emit?": RxJS on its own, no Angular.
//
// Every snippet runs right here ("Run it"): the page loads RxJS's own browser bundle, so `of`,
// `map`, `Subject`… are available without imports. `node verify.mjs` runs them all with the
// RxJS installed in ../../Exercises/solution and checks each answer.

registerQuiz({
    id: "what-does-it-emit",
    title: "What does it emit?",
    description: "RxJS snippets: laziness, operators, subjects, errors and the four kinds of mapping.",
    ordered: true,
    questions: [
        {
            question: "An observable is created but nobody subscribes. What is printed?",
            code: `const numbers = new Observable((subscriber) => {
    console.log("body");
    subscriber.next(1);
});
console.log("created");`,
            options: ["created", "body created", "created body", "body"],
            answer: 0,
            comment: "Observables are lazy: the function inside runs only when someone subscribes, once for each subscriber. A promise is the opposite. Its body runs at once, even if nobody ever calls then().",
        },
        {
            question: "Two subscribers to the same observable. How many times does the body run?",
            code: `const numbers = new Observable((subscriber) => {
    console.log("body");
    subscriber.next(1);
});
numbers.subscribe();
numbers.subscribe();`,
            options: ["body body", "body"],
            answer: 0,
            comment: "Each subscription starts its own run. This is called a cold observable. With HttpClient it means two subscribers send two requests.",
        },
        {
            question: "Is of() synchronous? What order?",
            code: `console.log("before");
of(1, 2).subscribe((x) => console.log(x));
console.log("after");`,
            options: ["before 1 2 after", "before after 1 2"],
            answer: 0,
            comment: "of and from emit everything during subscribe(), synchronously. An observable is not asynchronous by itself. It is async only when its source is: a timer, an event, a request.",
        },
        {
            question: "A promise and an observable, side by side. In which order?",
            code: `Promise.resolve("promise").then((x) => console.log(x));
of("observable").subscribe((x) => console.log(x));
console.log("end");`,
            options: ["observable end promise", "promise observable end", "end promise observable", "observable promise end"],
            answer: 0,
            comment: "then() callbacks always wait for the microtask queue (Lecture 05's event loop), even for an already-resolved promise. of() delivers its value inside subscribe().",
        },
        {
            question: "map, then filter. What is printed?",
            code: `of(1, 2, 3).pipe(
    map((x) => x * 10),
    filter((x) => x > 10),
).subscribe((x) => console.log(x));`,
            options: ["20 30", "10 20 30", "2 3", "30"],
            answer: 0,
            comment: "Each value goes through the whole pipe on its own: 1 becomes 10 and is filtered out, 2 becomes 20, 3 becomes 30. Operators are the array methods, applied one value at a time.",
        },
        {
            question: "scan versus reduce. What is printed?",
            code: `of(1, 2, 3).pipe(scan((sum, x) => sum + x, 0)).subscribe((x) => console.log(x));`,
            options: ["1 3 6", "6", "0 1 3 6", "1 2 3"],
            answer: 0,
            comment: "scan emits the running total after every value; reduce emits only the final total, when the source completes. On a stream that never completes, reduce would never emit.",
        },
        {
            question: "A Subject, subscribed to late. What is printed?",
            code: `const subject = new Subject();
subject.next(1);
subject.subscribe((x) => console.log(x));
subject.next(2);`,
            options: ["2", "1 2", "1", "nothing"],
            answer: 0,
            comment: "A Subject is hot: it does not remember. A subscriber gets only what is sent after it subscribed.",
        },
        {
            question: "A BehaviorSubject, subscribed to late. What is printed?",
            code: `const current = new BehaviorSubject(0);
current.next(1);
current.subscribe((x) => console.log(x));
current.next(2);`,
            options: ["1 2", "2", "0 1 2", "0 2"],
            answer: 0,
            comment: "A BehaviorSubject always has a current value, and gives it to every new subscriber straight away. That is what a signal does too. Before signals, Angular services held state in BehaviorSubjects.",
        },
        {
            question: "A ReplaySubject(2). What does a late subscriber get?",
            code: `const replay = new ReplaySubject(2);
replay.next("a");
replay.next("b");
replay.next("c");
replay.subscribe((x) => console.log(x));`,
            options: ["b c", "a b c", "c", "a b"],
            answer: 0,
            comment: "A ReplaySubject keeps the last n values and replays them to each new subscriber.",
        },
        {
            question: "An error in the middle of a stream. What is printed?",
            code: `of(1, 2, 3).pipe(
    map((x) => {
        if (x === 2) throw new Error("bad");
        return x;
    }),
).subscribe({
    next: (x) => console.log(x),
    error: () => console.log("error"),
    complete: () => console.log("complete"),
});`,
            options: ["1 error", "1 error 3", "1 error complete", "1 3 error"],
            answer: 0,
            comment: "An error ends the stream: 3 is never processed, and complete is never called. A stream ends with either error or complete, never both.",
        },
        {
            question: "The same error, with catchError. What is printed?",
            code: `of(1, 2, 3).pipe(
    map((x) => {
        if (x === 2) throw new Error("bad");
        return x;
    }),
    catchError(() => of(0)),
).subscribe({
    next: (x) => console.log(x),
    complete: () => console.log("complete"),
});`,
            options: ["1 0 complete", "1 0 3 complete", "1 3 complete", "0 complete"],
            answer: 0,
            comment: "catchError replaces the failed stream with another one, here of(0), but the original is still over, so 3 never comes. This is why catchError belongs inside a switchMap: there it replaces only the failed request, and the outer stream lives on.",
        },
        {
            question: "take(2) on an endless interval, with finalize. What is printed?",
            code: `interval(10).pipe(
    take(2),
    finalize(() => console.log("cleanup")),
).subscribe((x) => console.log(x));`,
            wait: 200,
            options: ["0 1 cleanup", "0 1", "1 2 cleanup", "cleanup 0 1"],
            answer: 0,
            comment: "interval starts at 0. take(2) completes after two values and unsubscribes from the interval, so the timer stops. finalize runs on complete, on error and on unsubscribe.",
        },
        {
            question: "switchMap: each value starts a 10 ms timer. What is printed?",
            code: `from([1, 2, 3]).pipe(
    switchMap((x) => timer(10).pipe(map(() => x))),
).subscribe((x) => console.log(x));`,
            wait: 200,
            options: ["3", "1 2 3", "1", "3 2 1"],
            answer: 0,
            comment: "All three values arrive at once. Each new one cancels the previous timer, so only the last survives. A search box needs exactly this: only the latest answer counts.",
        },
        {
            question: "The same with concatMap?",
            code: `from([1, 2, 3]).pipe(
    concatMap((x) => timer(10).pipe(map(() => x))),
).subscribe((x) => console.log(x));`,
            wait: 200,
            options: ["1 2 3", "3", "1", "3 2 1"],
            answer: 0,
            comment: "concatMap queues: it starts the next inner observable only when the previous one completes. Nothing is lost and the order is kept, but each one waits its turn.",
        },
        {
            question: "And exhaustMap?",
            code: `from([1, 2, 3]).pipe(
    exhaustMap((x) => timer(10).pipe(map(() => x))),
).subscribe((x) => console.log(x));`,
            wait: 200,
            options: ["1", "3", "1 2 3", "1 3"],
            answer: 0,
            comment: "exhaustMap ignores new values while one is still running. 2 and 3 arrive while 1's timer is busy, so they are dropped. That is what a Save button needs: a double click should not save twice.",
        },
        {
            question: "mergeMap with different durations. In which order?",
            code: `from([30, 10, 20]).pipe(
    mergeMap((ms) => timer(ms).pipe(map(() => ms))),
).subscribe((x) => console.log(x));`,
            wait: 200,
            options: ["10 20 30", "30 10 20", "30", "10"],
            answer: 0,
            comment: "mergeMap runs all of them at once, and results arrive in the order they finish, not the order they started. If an old search finishes after a new one, it overwrites the new results.",
        },
        {
            question: "combineLatest of two synchronous streams. What is printed?",
            code: `combineLatest([of(1, 2), of("a", "b")]).subscribe(
    ([n, letter]) => console.log(n + letter),
);`,
            options: ["2a 2b", "1a 2b", "1a 1b 2a 2b", "2b"],
            answer: 0,
            comment: "combineLatest emits when any source emits, once every source has emitted at least once. of(1, 2) finishes before the second stream starts, so its latest value is already 2. Timing decides what combines with what.",
        },
        {
            question: "One timer, shared. How many times does \"request\" print?",
            code: `const request = timer(10).pipe(
    map(() => console.log("request")),
    share(),
);
request.subscribe();
request.subscribe();`,
            wait: 200,
            options: ["request", "request request"],
            answer: 0,
            comment: "share() turns a cold observable hot: subscribers share one run. Without share(), there would be two timers and two \"request\"s, just as two subscriptions to an HttpClient call send two requests.",
        },
    ],
});
