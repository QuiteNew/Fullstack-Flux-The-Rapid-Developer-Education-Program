// Quiz data — "Which page?": what the router shows for a URL.
//
// Every answer is checked by a test with the same route table: see
// ../../Exercises/solution/src/app/route-quiz.spec.ts (and app.routes.spec.ts).
// Shown, not run.

registerQuiz({
    id: "which-page",
    title: "Which page?",
    description: "Route tables and URLs. What does the router show — or say?",
    questions: [
        {
            question: "The user opens /items. Which component is shown?",
            code: `const routes: Routes = [
  { path: '**', component: Missing },
  { path: 'items', component: List },
];`,
            run: false,
            options: ["Missing", "List", "Both", "An error: two routes match"],
            answer: 0,
            comment: "Routes are tried in order, and the first match wins. ** matches everything — so it goes last.",
        },
        {
            question: "The user opens /items/new. Which component is shown?",
            code: `const routes: Routes = [
  { path: 'items/:id', component: Detail },  // id = input.required({ transform: numberAttribute })
  { path: 'items/new', component: NewItem },
];`,
            run: false,
            options: ["Detail, with id NaN", "NewItem", "Detail, with id undefined", "An error"],
            answer: 0,
            comment: ":id matches any segment — including \"new\" — and Number(\"new\") is NaN. Put the fixed path first: items/new, then items/:id.",
        },
        {
            question: "What happens with this redirect?",
            code: `const routes: Routes = [
  { path: '', redirectTo: 'items' },
  { path: 'items', component: List },
];`,
            run: false,
            options: [
                "The router rejects it: an empty-path redirect needs pathMatch: 'full'",
                "/ goes to /items",
                "Every URL goes to /items",
                "Nothing — the route is ignored",
            ],
            answer: 0,
            comment: "Every URL starts with the empty path, so a prefix match would redirect everything — the router refuses the configuration and says so. { path: '', pathMatch: 'full', redirectTo: 'items' }.",
        },
        {
            question: "The app uses provideRouter(routes) — without withComponentInputBinding(). The user opens /items/7. What is in the component's id input?",
            code: `// { path: 'items/:id', component: Detail }
readonly id = input<string>();`,
            run: false,
            options: ["undefined", "\"7\"", "7", "An error"],
            answer: 0,
            comment: "Binding route parameters to inputs is opt-in: provideRouter(routes, withComponentInputBinding()). Without it you would read them from ActivatedRoute instead.",
        },
        {
            question: "Now with withComponentInputBinding(). What does id hold for /items/7?",
            code: `readonly id = input<string>();`,
            run: false,
            options: ["\"7\" — a string", "7 — a number", "undefined", "[\"7\"]"],
            answer: 0,
            comment: "Everything in a URL is text. input({ transform: numberAttribute }) turns it into a number.",
        },
        {
            question: "/items?id=42 — with input binding on, what does the id input get?",
            code: `// { path: 'items', component: Detail }  — no :id in the path
readonly id = input<string>();`,
            run: false,
            options: ["\"42\"", "undefined — only path parameters are bound", "42", "An error"],
            answer: 0,
            comment: "Query parameters are bound by name too (and route data). That is how the conference list reads ?track=Angular.",
        },
        {
            question: "A logged-out user opens /stats. What is the URL afterwards?",
            code: `export const authGuard: CanActivateFn = (_route, state) =>
  inject(Session).loggedIn()
    || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

// { path: 'stats', component: Stats, canActivate: [authGuard] }`,
            run: false,
            options: ["/login?returnUrl=%2Fstats", "/stats", "/login", "The page stays where it was, with an error"],
            answer: 0,
            comment: "Returning a UrlTree means \"go here instead\". The returnUrl lets the login page send the user back afterwards. (%2F is an encoded /.)",
        },
        {
            question: "In the talk detail page at /conference/talks/4, where does this link go?",
            code: `<a routerLink="..">All talks</a>`,
            run: false,
            options: ["/conference/talks", "/conference", "/", "/conference/talks/4"],
            answer: 0,
            comment: "Relative links work like folders: .. is one level up from the current route. The same code keeps working if the whole section moves to another path.",
        },
    ],
});
