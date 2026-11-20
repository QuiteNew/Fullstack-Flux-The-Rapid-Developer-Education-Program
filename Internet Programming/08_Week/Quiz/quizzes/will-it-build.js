// Quiz data — "Will it build?": templates, as the Angular 22 compiler sees them.
//
// Each answer was settled by compiling the snippet with `ng build` (Angular 22.2) and, where it
// built, opening the page. Shown, not run.

registerQuiz({
    id: "will-it-build",
    title: "Will it build?",
    description: "Template snippets an AI might give you. What does the Angular 22 compiler — and the page — do?",
    questions: [
        {
            question: "@for without track. What happens?",
            code: `@for (item of items()) {
  <p>{{ item.name }}</p>
}`,
            run: false,
            options: [
                "The build fails: @for loop must have a \"track\" expression",
                "It builds, and tracks by index",
                "It builds with a warning",
                "It builds, and tracks by object identity",
            ],
            answer: 0,
            comment: "track is required. Use something unique and stable — usually an id: track item.id.",
        },
        {
            question: "A signal in an interpolation, without (). What happens?",
            code: `<p>{{ count }}</p>     <!-- count = signal(0) -->`,
            run: false,
            options: [
                "It builds with warnings (NG8109), and the page shows [Signal (count): 0]",
                "The build fails",
                "It builds and shows 0 — Angular calls the signal for you",
                "It builds and shows nothing",
            ],
            answer: 0,
            comment: "Only a warning — easy to miss in a long build log. Read the warnings, not just the errors.",
        },
        {
            question: "*ngFor in a standalone component that does not import it. What happens?",
            code: `<li *ngFor="let item of items()">{{ item.name }}</li>`,
            run: false,
            options: [
                "It builds with a warning (NG8103); the list is empty, and the console shows an error (NG0303)",
                "The build fails",
                "It builds and works — *ngFor is built in",
                "It builds, and the page shows an error",
            ],
            answer: 0,
            comment: "No build error, no items — just an empty comment in the DOM. The only loud signal is in the browser console: NG0303, \"Can't bind to 'ngForOf'\". AI tools that write *ngFor often forget the import. Use @for.",
        },
        {
            question: "An arrow function in an event binding. Allowed?",
            code: `<button (click)="count.update(n => n + 1)">+1</button>`,
            run: false,
            options: [
                "Yes — it builds and works in Angular 22",
                "No — templates cannot contain arrow functions",
                "Only with a pipe",
                "Only inside @let",
            ],
            answer: 0,
            comment: "Older Angular did not allow arrow functions in templates, so older answers will tell you to add a method. For anything longer than one step, a method in the class is still clearer.",
        },
        {
            question: "Two-way binding to a signal. Which one is right?",
            code: `<!-- rating = signal(3);  the child has value = model(0) -->
<uacs-star-rating [(value)]="rating" />
<uacs-star-rating [(value)]="rating()" />`,
            run: false,
            options: [
                "The first: [(value)] takes the signal itself; the second fails to build",
                "The second: signals must always be called in templates",
                "Both work",
                "Neither: model() cannot be bound to a signal",
            ],
            answer: 0,
            comment: "Two-way binding needs something it can write to — the signal. rating() is just a number. (\"Unsupported expression in a two-way binding\".)",
        },
        {
            question: "Binding a table cell's colspan. What happens?",
            code: `<td [colspan]="span()">…</td>
<td [attr.colspan]="span()">…</td>`,
            run: false,
            options: [
                "The first fails to build (\"Can't bind to 'colspan'\"); the second works",
                "Both work",
                "The first works; the second fails",
                "Both fail — colspan cannot be bound",
            ],
            answer: 0,
            comment: "[x] binds a DOM property, and the property is colSpan, not colspan. [attr.x] sets the HTML attribute instead. (aria-* is the exception: Angular 22 accepts [aria-label] directly.)",
        },
        {
            question: "Which is the modern way to add a CSS class conditionally?",
            options: [
                "[class.selected]=\"isSelected()\"",
                "[ngClass]=\"{ selected: isSelected() }\"",
                "class=\"{{ isSelected() ? 'selected' : '' }}\"",
                "[style.class]=\"'selected'\"",
            ],
            answer: 0,
            comment: "[class.x] needs no import and no extra directive. ngClass still works, but the Angular rules tell AI not to use it.",
        },
        {
            question: "A value used several times in a template. What avoids repeating the expression?",
            code: `<p>{{ visible().length }} of {{ all().length }}</p>
@for (row of visible(); track row.id) { … }`,
            run: false,
            options: [
                "@let rows = visible(); — then use rows",
                "A pipe",
                "A new signal set in ngOnInit",
                "Nothing — templates cannot declare variables",
            ],
            answer: 0,
            comment: "@let declares a read-only template variable. (Calling visible() several times is cheap anyway: it is a computed, so it is memoized.)",
        },
    ],
});
