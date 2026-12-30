// Quiz data — "Which form API is this?": recognising the three Angular form APIs, and the
// Signal Forms details that trip people up. The snippets are TypeScript and templates, so they
// say `run: false`. The answers about behaviour are backed by the solution's build and tests
// (Lecture11/Exercises/solution).

registerQuiz({
    id: "which-form-api",
    title: "Which form API is this?",
    description: "Template-driven, reactive, or Signal Forms, and the details of Signal Forms.",
    ordered: true,
    questions: [
        {
            question: "Which form API is this?",
            code: `<input name="email" [(ngModel)]="user.email" required email />`,
            run: false,
            options: ["Template-driven forms", "Reactive forms", "Signal Forms"],
            answer: 0,
            comment: "ngModel: the rules are attributes in the template, and the value is written into user.email in place. Lecture 08's todo bug came from exactly this.",
        },
        {
            question: "Which form API is this?",
            code: `form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
});`,
            run: false,
            options: ["Reactive forms", "Template-driven forms", "Signal Forms"],
            answer: 0,
            comment: "FormBuilder, FormGroup, Validators: reactive forms. Most existing Angular code, and most AI answers, look like this.",
        },
        {
            question: "Which form API is this?",
            code: `model = signal({ email: '' });
form = form(this.model, (p) => {
    required(p.email);
    email(p.email);
});`,
            run: false,
            options: ["Signal Forms", "Reactive forms", "Template-driven forms"],
            answer: 0,
            comment: "The model is a signal, form() wraps it, and the rules are functions applied to paths (p.email). Stable since Angular 22.",
        },
        {
            question: "Which form API does this template belong to?",
            code: `<input id="email" formControlName="email" />`,
            run: false,
            options: ["Reactive forms", "Signal Forms", "Template-driven forms"],
            answer: 0,
            comment: "formControlName (inside a [formGroup]) connects an input to a FormControl. The Signal Forms equivalent is [formField]=\"form.email\".",
        },
        {
            question: "And this one?",
            code: `<input id="email" [formField]="form.email" />`,
            run: false,
            options: ["Signal Forms", "Reactive forms", "Template-driven forms"],
            answer: 0,
            comment: "[formField] binds an input to a field of a Signal Forms tree. form.email is the field; form.email() is its state (value, valid, touched…).",
        },
        {
            question: "this.form.controls.email.valueChanges: what is it?",
            options: ["an observable (reactive forms)", "a signal (Signal Forms)", "a plain string"],
            answer: 0,
            comment: "Reactive forms report changes as an observable (Lecture 10). In Signal Forms, the value is a signal: form.email().value().",
        },
        {
            question: "A schema is defined with schema<Registration>((p) => { … }). Inside form(model, (p) => { … }), you write registrationSchema(p). What happens?",
            options: [
                "It does not compile: a Schema is not callable; use apply(p, registrationSchema)",
                "It works: a schema is a function",
                "It compiles, but the rules are ignored",
            ],
            answer: 0,
            comment: "TS2349: \"Type 'Schema<Registration>' has no call signatures.\" (it happened while writing the solution). apply(path, schema) attaches a schema's rules at a path.",
        },
        {
            question: "Your CSS has input.ng-invalid.ng-touched { border: red }. With Signal Forms, nothing turns red. Why?",
            options: [
                "Signal Forms add no CSS classes unless provideSignalFormsConfig asks for them",
                "Signal Forms use the class field-invalid instead",
                "Signal Forms never mark fields as touched",
            ],
            answer: 0,
            comment: "Reactive and template-driven forms always add ng-* classes; Signal Forms do not. provideSignalFormsConfig({ classes: NG_STATUS_CLASSES }) (from @angular/forms/signals/compat) brings them back.",
        },
        {
            question: "When should a field's error message appear?",
            options: [
                "once the field is touched (left), or when the user tries to submit",
                "as soon as the page loads",
                "only after a successful submit",
            ],
            answer: 0,
            comment: "Errors on fields nobody has used yet shout at people before they have typed anything. Submitting marks every field as touched, so all the problems appear at once.",
        },
        {
            question: "The submission action catches a failure and returns { kind: 'server', message: 'Registration failed.' }, with no fieldTree. Where does the error end up?",
            options: [
                "on the form itself: form().errors()",
                "on the first field of the form",
                "nowhere: errors need a fieldTree",
            ],
            answer: 0,
            comment: "An error without a fieldTree lands on the field that was submitted, here the whole form. The solution shows form().errors() above the Register button.",
        },
        {
            question: "An edit form must start from the loaded post, and still let the user type. What holds the form's model?",
            options: [
                "linkedSignal(() => …the loaded post…)",
                "signal(…the loaded post…)",
                "computed(() => …the loaded post…)",
            ],
            answer: 0,
            comment: "signal() would take the value once, before the post has loaded. computed() cannot be written to. linkedSignal follows the loaded post and can be written to in between (Lecture 08).",
        },
        {
            question: "The user saves an edited post. In what order should the code do things?",
            options: [
                "save, then reset() the form, then navigate away",
                "save, then navigate away, then reset() the form",
                "navigate away, then save",
            ],
            answer: 0,
            comment: "reset() makes the saved values the new clean state, so dirty() is false. Navigate first, and the unsaved-changes guard asks about changes that are already saved.",
        },
    ],
});
