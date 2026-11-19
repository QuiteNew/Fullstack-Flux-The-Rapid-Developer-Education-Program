// Quiz data — "Old or modern?": spot the outdated Angular that AI tools still write.
//
// Every snippet is shown, not run (`run: false`). Each question asks for the Angular 22
// replacement — the same rules as the AGENTS.md file that `ng new` generates.

registerQuiz({
    id: "old-or-modern",
    title: "Old or modern?",
    description: "Angular code that AI assistants still write. What is the Angular 22 way?",
    questions: [
        {
            question: "What replaces *ngFor in Angular 22?",
            code: `<li *ngFor="let movie of movies">{{ movie.title }}</li>`,
            run: false,
            options: [
                "@for (movie of movies; track movie.id) { <li>{{ movie.title }}</li> }",
                "<li ng-repeat=\"movie in movies\">{{ movie.title }}</li>",
                "<li [for]=\"movies\">{{ movie.title }}</li>",
                "Nothing — *ngFor is still the recommended way",
            ],
            answer: 0,
            comment: "Built-in control flow. *ngFor has been deprecated since v20; @for also requires a track expression. (ng-repeat is AngularJS — from 2010.)",
        },
        {
            question: "And *ngIf with an else?",
            code: `<p *ngIf="loading; else list">Loading…</p>
<ng-template #list> … </ng-template>`,
            run: false,
            options: [
                "@if (loading) { <p>Loading…</p> } @else { … }",
                "<p [if]=\"loading\">Loading…</p>",
                "<p *if=\"loading\">Loading…</p>",
                "<ng-if [condition]=\"loading\">Loading…</ng-if>",
            ],
            answer: 0,
            comment: "No more ng-template references just for an else branch.",
        },
        {
            question: "What is the Angular 22 way to declare this input?",
            code: `@Input() movie!: Movie;`,
            run: false,
            options: [
                "readonly movie = input.required<Movie>();",
                "@Input({ signal: true }) movie!: Movie;",
                "readonly movie = signal<Movie>();",
                "constructor(@Inject('movie') movie: Movie) {}",
            ],
            answer: 0,
            comment: "input() makes the input a signal: read it as movie(). input.required() for inputs the parent must always pass.",
        },
        {
            question: "And this output?",
            code: `@Output() chosen = new EventEmitter<Movie>();`,
            run: false,
            options: [
                "readonly chosen = output<Movie>();",
                "readonly chosen = signal<Movie | undefined>(undefined);",
                "readonly chosen = new Subject<Movie>();",
                "@Output() chosen = output<Movie>();",
            ],
            answer: 0,
            comment: "output() — emitted the same way: this.chosen.emit(movie).",
        },
        {
            question: "An input paired with an output for two-way binding. What replaces the pair?",
            code: `@Input() value = 0;
@Output() valueChange = new EventEmitter<number>();`,
            run: false,
            options: [
                "readonly value = model(0);",
                "readonly value = input(0, { twoWay: true });",
                "readonly value = signal(0);",
                "readonly value = linkedSignal(0);",
            ],
            answer: 0,
            comment: "model() is a writable input: the parent binds it with [(value)].",
        },
        {
            question: "What is the Angular 22 way to get the HttpClient?",
            code: `constructor(private http: HttpClient) {}`,
            run: false,
            options: [
                "private readonly http = inject(HttpClient);",
                "private readonly http = new HttpClient();",
                "@Inject() private http!: HttpClient;",
                "private readonly http = signal(HttpClient);",
            ],
            answer: 0,
            comment: "inject() — usable in field initializers, so the constructor is often not needed at all.",
        },
        {
            question: "A singleton service. What does Angular 22 add for this?",
            code: `@Injectable({ providedIn: 'root' })
export class MovieService { … }`,
            run: false,
            options: [
                "@Service() — the same, shorter",
                "@Singleton()",
                "@Injectable({ providedIn: 'app' })",
                "Nothing — services were removed in favour of signals",
            ],
            answer: 0,
            comment: "New in v22. @Injectable({ providedIn: 'root' }) still works, and you will see it everywhere.",
        },
        {
            question: "Why might this component never show the movies in a new Angular 22 app?",
            code: `movies: Movie[] = [];

ngOnInit() {
  this.http.get<Movie[]>('movies.json')
    .subscribe(m => this.movies = m);
}`,
            run: false,
            options: [
                "The app is zoneless: setting a plain field in a callback does not tell Angular to update the page",
                "HttpClient cannot load files from the public folder",
                "ngOnInit is not called in Angular 22",
                "subscribe() was removed from RxJS",
            ],
            answer: 0,
            comment: "Exactly what happens in exercise 4: it compiles, the request succeeds, and the page stays on \"Loading…\". Signals tell Angular when they change; plain fields do not.",
        },
        {
            question: "So what is the modern way to load that data?",
            code: `this.http.get<Movie[]>('movies.json').subscribe(m => this.movies = m);`,
            run: false,
            options: [
                "readonly movies = httpResource<Movie[]>(() => 'movies.json', { defaultValue: [] });",
                "setTimeout(() => this.movies = …) to give Angular time",
                "Add zone.js back to package.json",
                "Call ngOnInit() again after the data arrives",
            ],
            answer: 0,
            comment: "httpResource gives value(), isLoading() and error() as signals — no subscribe(), nothing to unsubscribe. (toSignal() works too.)",
        },
        {
            question: "What replaces [ngClass] here?",
            code: `<div [ngClass]="{ selected: isSelected }">`,
            run: false,
            options: [
                "<div [class.selected]=\"isSelected\">",
                "<div [ngClass.selected]=\"isSelected\">",
                "<div class=\"{{ isSelected ? 'selected' }}\">",
                "<div [style.selected]=\"isSelected\">",
            ],
            answer: 0,
            comment: "Plain [class] and [style] bindings. AGENTS.md: \"Do NOT use ngClass, use class bindings instead.\"",
        },
        {
            question: "What is outdated about this component?",
            code: `@Component({
  selector: 'app-movie-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  …
})`,
            run: false,
            options: [
                "All three lines: standalone and OnPush are the defaults, and CommonModule imports more than the template needs",
                "Nothing — this is exactly how Angular 22 components look",
                "Only the selector: it should not start with app-",
                "Only OnPush: Angular 22 removed it",
            ],
            answer: 0,
            comment: "standalone: true has been the default since v19 and OnPush since v22. Import only the pipes and directives the template uses.",
        },
        {
            question: "Which file name does a new Angular 22 project use for the root component?",
            options: ["app.ts", "app.component.ts", "app.module.ts", "root.component.ts"],
            answer: 0,
            comment: "The 2025 style guide drops the type from file names. app.component.ts is from older projects — and older AI answers.",
        },
        {
            question: "What does an AppModule do in a new Angular 22 project?",
            code: `@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, HttpClientModule],
  bootstrap: [AppComponent],
})
export class AppModule {}`,
            run: false,
            options: [
                "There is none: main.ts calls bootstrapApplication(App, appConfig), and providers go in app.config.ts",
                "It is still required, next to app.config.ts",
                "It replaces app.routes.ts",
                "It is generated only when you choose SSR",
            ],
            answer: 0,
            comment: "Standalone components import what they use; application-wide providers such as provideHttpClient() go in app.config.ts.",
        },
        {
            question: "@HostListener on a component or directive. What do the Angular rules say instead?",
            code: `@HostListener('click')
onClick() { … }`,
            run: false,
            options: [
                "Put it in the host object of the decorator: host: { '(click)': 'onClick()' }",
                "Use addEventListener in ngOnInit",
                "Use @Output() click = new EventEmitter()",
                "Use (click) on document.body",
            ],
            answer: 0,
            comment: "AGENTS.md: do not use @HostBinding / @HostListener; use the host object of @Component or @Directive.",
        },
        {
            question: "The AI says Signal Forms are experimental. In Angular 22, is that true?",
            options: [
                "No — Signal Forms became part of the public API in v22",
                "Yes — they are still experimental",
                "They were removed in v22",
                "They only work with zone.js",
            ],
            answer: 0,
            comment: "Experimental in v21, public in v22. Even Angular's own AI tutor still says \"experimental\" — always check which version an answer assumes.",
        },
    ],
});
