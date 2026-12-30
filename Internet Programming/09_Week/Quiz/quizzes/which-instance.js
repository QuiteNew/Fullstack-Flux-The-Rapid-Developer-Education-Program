// Quiz data — "Which instance?": dependency injection, with Angular's real injectors.
//
// Components and services get their dependencies from injectors. These snippets build small
// injectors by hand with Injector.create, so you can see the rules without a whole app. The page
// does not load Angular (`run: false`); `node verify.mjs` runs every snippet with @angular/core.

registerQuiz({
    id: "which-instance",
    title: "Which instance?",
    description: "Injectors, providers and inject(). Every answer is checked against real Angular.",
    ordered: true,
    questions: [
        {
            question: "Asking the same injector twice. The same object?",
            code: `class Logger {}
const injector = Injector.create({
    providers: [{ provide: Logger, useClass: Logger, deps: [] }],
});
console.log(injector.get(Logger) === injector.get(Logger));`,
            run: false, verifyWith: "angular",
            options: ["true", "false"],
            answer: 0,
            comment: "An injector creates the instance the first time it is asked, and hands out the same one after that. That is what \"one instance for the app\" means for a root service.",
        },
        {
            question: "A child injector with no provider of its own. Where does the Logger come from?",
            code: `class Logger {}
const root = Injector.create({
    providers: [{ provide: Logger, useClass: Logger, deps: [] }],
});
const child = Injector.create({ providers: [], parent: root });
console.log(child.get(Logger) === root.get(Logger));`,
            run: false, verifyWith: "angular",
            options: ["true", "false"],
            answer: 0,
            comment: "An injector that does not have a provider asks its parent. Components are injectors too: a component without providers gets the app's services.",
        },
        {
            question: "Now the child has its own provider. Same object as the parent's?",
            code: `class Logger {}
const root = Injector.create({
    providers: [{ provide: Logger, useClass: Logger, deps: [] }],
});
const child = Injector.create({
    providers: [{ provide: Logger, useClass: Logger, deps: [] }],
    parent: root,
});
console.log(child.get(Logger) === root.get(Logger));`,
            run: false, verifyWith: "angular",
            options: ["false", "true"],
            answer: 0,
            comment: "The closest provider wins. This is providers: [TodoStore] on a component: that component (and its children) get their own TodoStore, separate from the app's.",
        },
        {
            question: "Injecting a value that is not a class. What is printed?",
            code: `const API_URL = new InjectionToken("API_URL");
const injector = Injector.create({
    providers: [{ provide: API_URL, useValue: "https://api.example.com" }],
});
console.log(injector.get(API_URL));`,
            run: false, verifyWith: "angular",
            options: ["https://api.example.com", "API_URL", "undefined", "an error"],
            answer: 0,
            comment: "A string has no class to use as its key, so an InjectionToken stands in for it. Configuration values — API addresses, page sizes — are typical.",
        },
        {
            question: "Nobody provides a Logger. What happens?",
            code: `class Logger {}
const injector = Injector.create({ providers: [] });
try {
    injector.get(Logger);
} catch (error) {
    console.log(error.message.split(":")[0]);
}`,
            run: false, verifyWith: "angular",
            options: ["NG0201", "NG0203", "undefined is printed", "a new Logger is created anyway"],
            answer: 0,
            comment: "NG0201: \"No provider found for Logger\". The fix is a provider — or, for an app-wide service, @Service() / providedIn: 'root', which provides itself.",
        },
        {
            question: "And if the dependency is optional?",
            code: `class Logger {}
const injector = Injector.create({ providers: [] });
console.log(injector.get(Logger, null));`,
            run: false, verifyWith: "angular",
            options: ["null", "an error", "undefined", "Logger"],
            answer: 0,
            comment: "The second argument is the fallback. In a component the same idea is inject(Logger, { optional: true }).",
        },
        {
            question: "inject() called from an ordinary function. What happens?",
            code: `class Logger {}
function getLogger() {
    return inject(Logger);
}
try {
    getLogger();
} catch (error) {
    console.log(error.message.split(":")[0]);
}`,
            run: false, verifyWith: "angular",
            options: ["NG0203", "NG0201", "it returns undefined", "it creates a Logger"],
            answer: 0,
            comment: "inject() only works where Angular is creating something: a field initializer, a constructor, a factory, a guard. Anywhere else there is no injector to ask — NG0203.",
        },
        {
            question: "The same function, run inside an injection context.",
            code: `class Logger {}
const injector = Injector.create({
    providers: [{ provide: Logger, useClass: Logger, deps: [] }],
});
const logger = runInInjectionContext(injector, () => inject(Logger));
console.log(logger === injector.get(Logger));`,
            run: false, verifyWith: "angular",
            options: ["true", "false", "an error", "undefined"],
            answer: 0,
            comment: "runInInjectionContext gives inject() an injector to use. The router does this for you when it calls a guard — that is why inject() works inside canActivate.",
        },
        {
            question: "A factory that uses inject(). What is printed?",
            code: `const API_URL = new InjectionToken("API_URL");
const MOVIES_URL = new InjectionToken("MOVIES_URL");
const injector = Injector.create({
    providers: [
        { provide: API_URL, useValue: "https://api.example.com" },
        { provide: MOVIES_URL, useFactory: () => inject(API_URL) + "/movies", deps: [] },
    ],
});
console.log(injector.get(MOVIES_URL));`,
            run: false, verifyWith: "angular",
            options: ["https://api.example.com/movies", "undefined/movies", "/movies", "an error"],
            answer: 0,
            comment: "A factory runs in an injection context, so it can inject other things. One value built from another — configured once, in one place.",
        },
        {
            question: "Two providers for the same token, both multi: true.",
            code: `const PLUGINS = new InjectionToken("PLUGINS");
const injector = Injector.create({
    providers: [
        { provide: PLUGINS, useValue: "spell-check", multi: true },
        { provide: PLUGINS, useValue: "word-count", multi: true },
    ],
});
console.log(JSON.stringify(injector.get(PLUGINS)));`,
            run: false, verifyWith: "angular",
            options: ['["spell-check","word-count"]', '"word-count"', '"spell-check"', "an error"],
            answer: 0,
            comment: "Without multi, the last provider would replace the first. With multi, they are collected into an array — how Angular gathers interceptors and validators.",
        },
        {
            question: "useExisting: an alias for another provider.",
            code: `class Logger {}
class AuditLog {}
const injector = Injector.create({
    providers: [
        { provide: Logger, useClass: Logger, deps: [] },
        { provide: AuditLog, useExisting: Logger },
    ],
});
console.log(injector.get(AuditLog) === injector.get(Logger));`,
            run: false, verifyWith: "angular",
            options: ["true", "false"],
            answer: 0,
            comment: "useExisting points one token at another provider — the same instance, two names. (useClass would create a second one.)",
        },
    ],
});
