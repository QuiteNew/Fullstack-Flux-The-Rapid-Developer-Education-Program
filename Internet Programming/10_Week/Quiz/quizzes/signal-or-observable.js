// Quiz data — "Signal or observable?": choosing the right tool in Angular, and how the bridges
// between the two behave.
//
// The code questions use Angular (`toSignal` from @angular/core/rxjs-interop), which the page
// does not load, so they say `run: false`. `node verify.mjs` runs them with the real Angular from
// ../../Exercises/solution. The other answers are backed by that app's tests.

registerQuiz({
    id: "signal-or-observable",
    title: "Signal or observable?",
    description: "Which tool fits, and what toSignal and httpResource really do.",
    ordered: true,
    questions: [
        {
            question: "The number of items in a shopping cart, shown in the header. Which fits best?",
            options: ["a computed signal over the cart", "a Subject", "an interval that checks the cart", "httpResource"],
            answer: 0,
            comment: "It is a value now that is derived from other state, which is exactly what computed is for. Ask yourself: is it a value now, or are they events over time?",
        },
        {
            question: "A search box: wait until the user stops typing, then search, and drop answers to old queries. Which fits?",
            options: [
                "debounceTime, distinctUntilChanged and switchMap (or debounced() with httpResource)",
                "mergeMap on every keystroke",
                "an effect() that calls fetch",
                "a computed() that calls HttpClient",
            ],
            answer: 0,
            comment: "Keystrokes are events over time, and waiting, skipping repeats and cancelling are operators on a stream. Angular 22's debounced() and httpResource cover the same case with signals.",
        },
        {
            question: "A Save button. A double click must not save twice. Which mapping operator?",
            options: ["exhaustMap", "switchMap", "mergeMap", "concatMap"],
            answer: 0,
            comment: "exhaustMap ignores clicks while a save is running. switchMap would cancel the first save midway, and mergeMap would send two.",
        },
        {
            question: "Five files to upload, one after another, in order. Which mapping operator?",
            options: ["concatMap", "switchMap", "exhaustMap", "mergeMap"],
            answer: 0,
            comment: "concatMap queues the uploads and starts each one when the previous completes. mergeMap would upload all five at once, which is fine if order and load do not matter.",
        },
        {
            question: "In a search pipeline, where does catchError go?",
            options: [
                "inside the switchMap, on the request",
                "at the very end of the pipe, after switchMap",
                "before debounceTime",
                "nowhere: errors are ignored by default",
            ],
            answer: 0,
            comment: "An error ends a stream. On the inner request it ends only that request and is replaced by an error state. On the outer stream it ends the whole search box: after one failure, typing does nothing.",
        },
        {
            question: "toSignal outside an injection context. What is printed?",
            code: `try {
    toSignal(of(1));
} catch (error) {
    console.log(error.message.split(":")[0]);
}`,
            run: false, verifyWith: "angular",
            options: ["NG0203", "NG0201", "1", "undefined"],
            answer: 0,
            comment: "toSignal subscribes and must unsubscribe when the component is destroyed, so it needs the component's injector. That means calling it in a field initializer or a constructor, the same rule as inject() (Lecture 09).",
        },
        {
            question: "toSignal, with requireSync, over of(1, 2, 3). What does the signal hold?",
            code: `const injector = Injector.create({ providers: [] });
runInInjectionContext(injector, () => {
    const numbers = toSignal(of(1, 2, 3), { requireSync: true });
    console.log(numbers());
});`,
            run: false, verifyWith: "angular",
            options: ["3", "1", "1,2,3", "undefined"],
            answer: 0,
            comment: "A signal holds one value: the latest. of() emits all three during subscribe, so by the time we read it, the signal holds 3. requireSync promises that a value arrives during subscribe; startWith(...) is the usual way to keep that promise.",
        },
        {
            question: "toSignal over a timer, read straight away. What is printed?",
            code: `const injector = Injector.create({ providers: [] });
runInInjectionContext(injector, () => {
    const later = toSignal(timer(10));
    console.log(later());
});`,
            run: false, verifyWith: "angular",
            options: ["undefined", "0", "NG0203", "null"],
            answer: 0,
            comment: "A signal must have a value at every moment, but nothing has arrived yet, so it is undefined (and its type says so). Give it an initialValue, or use requireSync if the stream starts synchronously.",
        },
        {
            question: "The observable fails. What happens when the signal is read?",
            code: `const injector = Injector.create({ providers: [] });
runInInjectionContext(injector, () => {
    const broken = toSignal(throwError(() => new Error("boom")), { initialValue: 0 });
    try {
        console.log(broken());
    } catch (error) {
        console.log("threw", error.message);
    }
});`,
            run: false, verifyWith: "angular",
            options: ["threw boom", "0", "undefined", "boom"],
            answer: 0,
            comment: "toSignal keeps the error and rethrows it whenever the signal is read, so the template that reads it fails. Turn errors into values before toSignal, for example with a catchError that returns { status: 'error' }.",
        },
        {
            question: "An httpResource whose request function returns undefined. What is its status()?",
            options: ["idle", "loading", "error", "resolved"],
            answer: 0,
            comment: "undefined means \"no request right now\", for example when no user is selected. Nothing is sent and value() is undefined (or the defaultValue). The solution's posts-page.spec.ts checks this.",
        },
        {
            question: "You call reload() on an httpResource that has data. What are status() and value() while it reloads?",
            options: [
                "reloading, and still the old data",
                "loading, and undefined",
                "reloading, and undefined",
                "resolved, and the old data",
            ],
            answer: 0,
            comment: "reloading keeps the previous value, so the page does not flash empty. When a request's parameters change it is loading instead, and the old value is gone, because it belonged to different parameters.",
        },
        {
            question: "The user changes the selection while an httpResource's request is still running. What happens to that request?",
            options: [
                "it is cancelled, and a new one is sent",
                "it finishes, and its answer is shown first",
                "the new request waits for it",
                "both answers are merged",
            ],
            answer: 0,
            comment: "A resource only cares about its latest parameters, and the outdated request is aborted. This is switchMap's behaviour, built in. HttpTestingController's request.cancelled is true in the solution's tests.",
        },
    ],
});
