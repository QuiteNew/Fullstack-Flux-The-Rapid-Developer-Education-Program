# Class 21 — Forms in Angular

Companion notes for `Class21-Forms.pptx`. The slides are the outline; this is the content.
Section numbers map to slide numbers.

So far, almost everything our Angular apps did was **show** data. Forms are the other half:
the user types, the app checks what was typed, sends it to a server, and copes with the answer.
This class builds on four earlier lectures:

- **Lecture 05** — talking to a server: the loading, error and empty states of a page
  ([Class 10](../../Lecture05/Materials/Class10-WebapiFetch.md#loading-error-and-empty-states)),
  and JSON that is typed but not checked
  ([The types are a promise nobody checks](../../Lecture05/Materials/Class10-WebapiFetch.md#the-types-are-a-promise-nobody-checks)).
- **Lecture 08** — signals, `computed` and `linkedSignal`
  ([Class 16](../../Lecture08/Materials/Class16-Signals.md)). Signal Forms are built on them.
  Lecture 08's class exercise also gave us the todo list whose `[(ngModel)]` changed an object
  **in place**, so the counter never moved. Lecture 09 explained why
  ([Why the counter does not move](../../Lecture09/Materials/Class17-ServicesDI.md#why-the-counter-does-not-move)).
  That bug is the template-driven form API at work, and it is one reason new code uses
  something else.
- **Lecture 09** — services with `@Service()` and `inject()`
  ([Class 17](../../Lecture09/Materials/Class17-ServicesDI.md#3-creating-a-service-slide-5)),
  route parameters as inputs with `withComponentInputBinding()`, and the `canDeactivate` guard
  for unsaved changes
  ([Class 18](../../Lecture09/Materials/Class18-Routing.md#candeactivate--unsaved-changes)).
- **Lecture 10** — `httpResource` with `parse`, `HttpClient` for writes, `firstValueFrom`,
  `switchMap`, and the two sets of types from
  [Server shape, client shape](../../Lecture10/Materials/Class20-AngularObservables.md#server-shape-client-shape).

The main question of the class: Angular has **three** form APIs. Which one do you write, and
which ones do you need to be able to read? The short answer, which the rest of these notes
explain: **write Signal Forms, read reactive forms**. Signal Forms are new in Angular 22, so
almost every existing Angular form, and almost every form an AI assistant writes for you, is a
reactive form.

Every example comes from the Lecture 11 solution project (`Lecture11/Exercises/solution`),
generated with Angular CLI 22.3.0 (`ng new solution --prefix uacs --ai-config claude-code`).
Its lockfile installs `@angular/forms` **22.3.2**, and that is what the tests ran against. It
builds, and its 35 tests pass. Like every Angular 22 project, it is **zoneless** and its
components are **OnPush** by default. Each template is in its own `.html` file. Every claim below
about how the forms behave was checked in one of three ways: by one of the solution's tests, by a
temporary test written for these notes against the same project (then deleted), or in the
browser. Where a claim comes only from the type definitions in
`node_modules/@angular/forms/types/`, the notes say so. The three small "log in" forms in
section 1 are **illustrations**, not part of the solution; they were also run in a temporary test.

The app's forms pages, one per exercise in
[Exercises11-Tasks.md](../Exercises/Exercises11-Tasks.md):

| Page | Exercise | What it shows |
|---|---|---|
| `/register` | [1](../Exercises/Exercises11-Tasks.md#exercise-1--a-signal-form) | a registration form with Signal Forms: a schema, a cross-field rule, a server check, submission |
| `/register-reactive` | [1.6](../Exercises/Exercises11-Tasks.md#16--the-same-form-from-an-ai-assistant-in-class) | the **same** form with reactive forms, "as an AI assistant would write it" |
| `/posts` | [2](../Exercises/Exercises11-Tasks.md#exercise-2--an-edit-form) | the posts, newest first, each linking to its edit page |
| `/posts/:id/edit` | 2 | load → edit → save with `PATCH`, plus the unsaved-changes guard |

The other pages of the app (`/accessibility`, `/defer`, `/ai-feature`) belong to
[Class 22](Class22-QualityAndReview.md). All pages read from and write to Lecture 10's
**json-server** (`npm run api`; `npm start` runs it together with the app), with the same data
([A backend of your own](../../Lecture10/Materials/Class20-AngularObservables.md#a-backend-of-your-own-json-server)).

**Contents**

1. [Three form APIs](#1-three-form-apis-slide-3)
2. [Signal Forms](#2-signal-forms-slide-4)
3. [Validation](#3-validation-slide-5)
4. [Submitting](#4-submitting-slide-6)
5. [Saving data](#5-saving-data-slide-7)
6. [Unsaved changes](#6-unsaved-changes-slide-8)
7. [Reactive forms you will meet](#7-reactive-forms-you-will-meet-slide-9)
8. [Common mistakes](#8-common-mistakes)
9. [Vocabulary](#9-vocabulary)

---

## 1. Three form APIs (slide 3)

A form has to keep track of more than the values. For every field, Angular needs to know:

- the **value**;
- whether it is **valid**, and if not, which **errors** it has;
- whether the user has **touched** it (been in it and left);
- whether the user has **changed** it (**dirty**), as opposed to an untouched, **pristine** field;
- whether a check is still running (**pending**), for example "is this username free?".

And the form as a whole needs the same things, combined. All three APIs keep this state. They
differ in **where** it lives, **where the rules** are written, and **how you read the value**.

To compare them, here is one small form, an email and a password, written three ways. These are
illustrations for this section, not files from the solution. Each one was run in a temporary
test: the button starts disabled, and a valid email plus a password of 8+ characters enables
it, in all three.

### Template-driven forms: `ngModel`

The oldest style. The template does everything: `[(ngModel)]` binds an input to a property, and
HTML attributes (`required`, `email`, `minlength`) become the rules.

```ts
// Illustration: template-driven
@Component({
  selector: 'uacs-login-td',
  imports: [FormsModule],
  templateUrl: './login-td.html',
})
export class LoginTd {
  protected readonly login = { email: '', password: '' };
  protected save(): void { console.log(this.login); }
}
```

```html
<!-- login-td.html -->
<form #f="ngForm" (ngSubmit)="save()">
  <label for="td-email">Email</label>
  <input id="td-email" name="email" type="email" [(ngModel)]="login.email" required email />
  <label for="td-password">Password</label>
  <input id="td-password" name="password" type="password" [(ngModel)]="login.password" required minlength="8" />
  <button type="submit" [disabled]="f.invalid">Log in</button>
</form>
```

- **State:** inside directives (`NgForm`, one `NgModel` per input) that Angular creates from the
  template. The component cannot see them unless it asks for them (with a template variable
  like `#f`, or a view query).
- **Rules:** attributes in the template.
- **Value:** the component's own object, **mutated**. After typing, `login` is the very same
  object as before, with a new `email` inside (checked: `toBe(before)` passed).

That last point is exactly Lecture 08's todo bug. An object changed in place does not notify a
signal, because a signal compares with `Object.is` and sees the same reference. In a zoneless,
signal-based app, a form that works by mutating objects is a trap.

### Reactive forms: `FormGroup`, `FormControl`

Part of Angular since Angular 2 (2016), and the standard ever since. The
component builds the form as a tree of objects; the template only connects inputs to them.

```ts
// Illustration: reactive forms
@Component({
  selector: 'uacs-login-reactive',
  imports: [ReactiveFormsModule],
  templateUrl: './login-reactive.html',
})
export class LoginReactive {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected save(): void { console.log(this.form.getRawValue()); }
}
```

```html
<!-- login-reactive.html -->
<form [formGroup]="form" (ngSubmit)="save()">
  <label for="rf-email">Email</label>
  <input id="rf-email" type="email" formControlName="email" />
  <label for="rf-password">Password</label>
  <input id="rf-password" type="password" formControlName="password" />
  <button type="submit" [disabled]="form.invalid">Log in</button>
</form>
```

- **State:** in `FormGroup` and `FormControl` objects that the component owns.
- **Rules:** `Validators.…` functions, in the component, next to each control.
- **Value:** `form.value` (or `getRawValue()`) for "now", and `form.valueChanges` for "over
  time". `valueChanges` is an **observable**
  ([Lecture 10](../../Lecture10/Materials/Class20-AngularObservables.md#reactive-forms-valuechanges)):
  in the temporary test it emitted the whole group's value once per change,
  `{"email":"a@b.mk","password":""}` and then `{"email":"a@b.mk","password":"secret123"}`.

The state properties (`form.invalid`, `control.touched`) are plain properties, not signals.

### Signal Forms: `form()`

New in Angular 22. The model is a **signal** that you own; `form()` builds a tree of fields
around it, and every piece of state is a signal.

```ts
// Illustration: Signal Forms
@Component({
  selector: 'uacs-login-signal',
  imports: [FormRoot, FormField],
  templateUrl: './login-signal.html',
})
export class LoginSignal {
  protected readonly model = signal({ email: '', password: '' });
  protected readonly form = form(
    this.model,
    (p) => {
      required(p.email);
      email(p.email);
      required(p.password);
      minLength(p.password, 8);
    },
    { submission: { action: async () => { console.log(this.model()); return undefined; } } },
  );
}
```

```html
<!-- login-signal.html -->
<form [formRoot]="form">
  <label for="sf-email">Email</label>
  <input id="sf-email" type="email" [formField]="form.email" />
  <label for="sf-password">Password</label>
  <input id="sf-password" type="password" [formField]="form.password" />
  <button type="submit" [disabled]="form().invalid()">Log in</button>
</form>
```

- **State:** in the field tree that `form()` returns; every property is a signal.
- **Rules:** in a **schema function**, `(p) => { … }`, written in TypeScript next to the model.
- **Value:** the model signal itself. Checked: `form().value()` is the same object as
  `model()`, and typing puts a **new** object into `model()`, leaving the old one unchanged.
  No mutation, so signals notice.

### Side by side

| | Template-driven | Reactive | Signal Forms |
|---|---|---|---|
| Import | `FormsModule` from `@angular/forms` | `ReactiveFormsModule` from `@angular/forms` | `FormField`, `FormRoot` from `@angular/forms/signals` |
| Where the state lives | directives created by the template | `FormGroup` / `FormControl` objects | a field tree around your signal |
| Where the rules live | attributes in the template | `Validators` in the component | a schema function |
| How you read the value | your object, mutated | `.value`, or `valueChanges` (an observable) | a signal |
| State such as `touched` | properties | properties | signals |
| CSS classes like `ng-invalid` | added automatically | added automatically | **not** added unless you ask (section 3) |
| Typical in | old tutorials, small forms | almost all existing Angular code | new code from Angular 22 on |

### New code: Signal Forms

Why Signal Forms for new code?

- **They fit the rest of the app.** Since Lecture 08, state is in signals. With Signal Forms,
  the form's value, validity and touched state are signals too. A `computed` can depend on them,
  a template reads them the same way as any other signal, and nothing needs `subscribe()`.
- **The model is yours.** It is a plain typed object in a signal. There is no form object that
  holds a second copy of the data.
- **The rules are TypeScript.** `p.email` is checked by the compiler. A typo in a field name is a
  compile error, not a silently ignored string.
- **They are stable.** Everything used in these notes is marked `@publicApi 22.0` in the type
  definitions. The only experimental part is an option for exposing a form to AI agents
  (`experimentalWebMcpTool`, `provideExperimentalWebMcpForms`), which we do not use.

And why you still need to **read** reactive forms:

- **Almost all existing code uses them.** Any Angular project older than Angular 22, any library,
  and any job you take next year will have `FormGroup`s in it.
- **AI assistants write them.** Assistants learned from that existing code, and Signal Forms have
  been public only since v22, so when you ask for "a registration form in Angular" you usually get
  `FormBuilder` and `Validators`. Exercise 1.6 is exactly that situation.
- **Your project tells assistants not to.** The `CLAUDE.md` that `ng new … --ai-config` generated
  contains, word for word:

  > - Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ …
  > - When not using Signal Forms, prefer Reactive forms instead of Template-driven ones

  An assistant that reads the file should follow it. Check that it did: a `FormGroup` where you
  asked for Signal Forms is one of the things the
  [task sheet](../Exercises/Exercises11-Tasks.md) tells you to look for.

Template-driven forms you will meet least. Treat `[(ngModel)]` as a warning sign in new code:
it writes into objects.

To see the three APIs with their state live, open the forms lab in [Demos/](Demos/)
(`Demos/forms-lab`): the same login form three times, side by side, each showing its value,
validity, touched state and errors as you type.

---

## 2. Signal Forms (slide 4)

### The model is a signal

Exercise 1's registration form starts with an interface for what the form produces
(`src/app/data/models.ts`):

```ts
/** What the registration form produces. The password never leaves the browser in this app. */
export interface Registration {
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly city: string;
  readonly password: string;
  readonly confirmPassword: string;
}
```

and an empty value for it (`src/app/registration/registration-schema.ts`):

```ts
export const emptyRegistration: Registration = {
  name: '',
  username: '',
  email: '',
  city: '',
  password: '',
  confirmPassword: '',
};
```

The component puts a copy into a signal. That signal **is** the form's data
(`src/app/registration/registration.ts`):

```ts
protected readonly model = signal({ ...emptyRegistration });
```

Why a copy (`{ ...emptyRegistration }`)? Typing does not mutate the object in the signal; the
form puts a new object in instead (section 1). The copy costs nothing, though, and makes it
obvious that this component owns its data.

Note that all properties are `readonly`. Signal Forms do not need to write into the object: each
change creates a new one, the same immutable update you learned in
[Class 16](../../Lecture08/Materials/Class16-Signals.md#update-immutably).

### `form(model)` creates a tree of fields

```ts
protected readonly form = form(this.model, (p) => { … }, { submission: { … } });
```

`form()` has three shapes (from the type definitions):

- `form(model)` — no rules;
- `form(model, schemaOrOptions)` — rules, **or** options;
- `form(model, schema, options)` — both.

It returns a **`FieldTree<Registration>`**. A field tree has the same shape as the model:

| Expression | What it is |
|---|---|
| `form` | the tree for the whole form |
| `form()` | the whole form's **state** (`FieldState`) |
| `form.name` | the tree for the `name` field |
| `form.name()` | the `name` field's state |

So there are two levels, and both appear in templates: `form.name` (no parentheses) is the
**field** you bind an input to, and `form.name()` is its **state**, which you read. For an
object inside the model, it goes deeper: a model with `address: { city }` gives
`form.address.city`.

### Each input is bound to a field

```html
<label for="reg-name">Name</label>
<input id="reg-name" [formField]="form.name" autocomplete="name" aria-describedby="reg-name-errors" />
```

`[formField]` is the `FormField` directive from `@angular/forms/signals`; the component lists it
in `imports`. It connects the input in both directions: typing writes the field's value (and so
the model), and a change of the model shows up in the input. The solution uses it on text,
`email`, `password` and `number` inputs and on a `<textarea>`.

A `type="number"` input works with a `number` in the model. The post edit form has
`likes: number`, and its test checks that a post with 100 likes shows `"100"` in the input
(`src/app/posts/post-edit.spec.ts`). There is no conversion code to write: the number stays a
number in the model.

### Value, validity, touched and dirty — all signals

A field's state (`form.name()`) is a `FieldState`. Its signals, as listed in the type
definitions:

| Signal | Meaning |
|---|---|
| `value` | the value (**writable**: `form.name().value.set('Ana')` writes into the model) |
| `controlValue` | what the input currently shows; differs from `value` only while a `debounce` waits |
| `valid` / `invalid` | no errors and nothing pending / at least one error |
| `errors` | this field's errors; `errorSummary` also includes the errors of the fields inside it |
| `touched` | the user has been in the field and left it |
| `dirty` | the user has changed the value |
| `pending` | an async rule is still running |
| `submitting` | a submission is running |
| `disabled`, `hidden`, `readonly`, `required` | set by rules (section 3) |

It also has two methods you will use: `markAsTouched()` and `reset(value?)`.

Two things about this table are worth reading twice.

**`valid()` is not `!invalid()`.** The type definitions say so explicitly. While the username
check is running and there are no other errors, `valid()` is `false` (something is pending) and
`invalid()` is `false` too (no errors yet). Checked in a temporary test: `pending: true, valid
false, invalid false`.

**`touched` and `dirty` are about the user, not about the value.** Checked in a temporary test:

- typing into a field (an `input` event) makes it dirty but **not** touched; leaving it (`blur`)
  makes it touched;
- typing something and then deleting it back to the original leaves the field **dirty**;
- changing the value from code, with `model.set(…)` or `form.password().value.set(…)`, makes
  nothing dirty;
- `reset()` makes everything untouched and pristine again, but keeps the value;
  `reset(value)` also sets the model to `value`.

The third point matters in section 5: when the edit page loads a post into the model, the form is
not dirty. The user has not changed anything yet.

The registration page shows this state live, under the form (`registration.html`):

```html
<details class="debug">
  <summary>The form's state, live</summary>
  <pre>valid: {{ form().valid() }} · touched: {{ form().touched() }} · dirty: {{ form().dirty() }} · pending: {{ form().pending() }}
value: {{ model().name }} / {{ model().username }} / {{ model().email }} / {{ model().city }}</pre>
</details>
```

Open it while you type. It is the quickest way to understand when each signal changes. (It
deliberately does not print the passwords.)

Because the state is made of signals, it works with everything from Lecture 08. The edit page
has `readonly dirty = computed(() => this.form().dirty());`, and in a zoneless, OnPush app the
template updates on its own whenever a signal it reads changes.

---

## 3. Validation (slide 5)

### Rules live in a schema, next to the model

The rules of the registration form are in their own file, next to the model
(`src/app/registration/registration-schema.ts`):

```ts
// Exercise 1: the rules live next to the model, not in the template. A schema is a function
// that attaches rules to paths (p.name, p.email, …); the form runs them whenever a value changes.
export const registrationSchema = schema<Registration>((p) => {
  required(p.name, { message: 'Enter your name.' });

  required(p.username, { message: 'Choose a username.' });
  pattern(p.username, /^[a-zA-Z0-9_]{3,15}$/, { message: 'Use 3–15 letters, digits or _.' });

  required(p.email, { message: 'Enter your email address.' });
  email(p.email, { message: 'That does not look like an email address.' });

  required(p.city, { message: 'Enter your city.' });

  required(p.password, { message: 'Choose a password.' });
  minLength(p.password, 8, { message: 'Use at least 8 characters.' });
  pattern(p.password, /\d/, { message: 'Use at least one digit.' });

  // A cross-field rule: the confirmation is checked against another field with valueOf.
  required(p.confirmPassword, { message: 'Type the password again.' });
  validate(p.confirmPassword, ({ value, valueOf }) =>
    value() !== '' && value() !== valueOf(p.password)
      ? { kind: 'mismatch', message: 'The passwords do not match.' }
      : null,
  );
});
```

Read it as a list of sentences: "the name is required", "the username must match this
pattern". `p` is a **path** into the model, not a value. `p.name` means "the `name` field,
whatever its value will be". The type definitions call the schema function "non-reactive": it
runs to **attach** the rules, not on every keystroke. The rules themselves are reactive: each one
runs again whenever the values it reads change, the same way a `computed` recomputes.

Why in a separate file, and not in the template? Because the rules are about the **data**, not
about how it is displayed. They can be read and reviewed in one place, the compiler checks every
path, and the same schema can be reused by another form with the same model. A rule written as
an HTML attribute, as in template-driven forms, is spread across the template and checked by
nobody.

### `schema()` and `apply()`

`schema<Registration>(fn)` wraps the rules in a reusable `Schema` object. A `Schema` is **not**
a function; checked: `typeof schema(…)` is `'object'`. So you cannot call it inside another
schema function. You attach it with `apply`:

```ts
protected readonly form = form(
  this.model,
  (p) => {
    apply(p, registrationSchema);   // the rules from registration-schema.ts
    // … more rules, here: the username check (below)
  },
  { submission: { … } },
);
```

You can also pass a schema straight to `form()` as the second argument (checked), as long as
there is nothing else to add. The edit page does it the `apply` way:
`form(this.model, (p) => apply(p, postSchema), { … })`.

`apply` has relatives for conditional and repeated rules (type definitions): `applyWhen` and
`applyWhenValue` attach a schema only while a condition holds, and `applyEach` attaches a schema
to **every item** of an array field. Our forms have no arrays, so you will not see `applyEach`
in the solution.

### Built-in rules

| Rule | Example | Notes |
|---|---|---|
| `required` | `required(p.name, { message: '…' })` | also takes `when: (ctx) => boolean` for "required only if…" |
| `email` | `email(p.email, { message: '…' })` | |
| `min`, `max` | `min(p.likes, 0, { message: '…' })` | numbers |
| `minLength`, `maxLength` | `minLength(p.password, 8, { … })` | strings (and arrays) |
| `pattern` | `pattern(p.username, /^[a-zA-Z0-9_]{3,15}$/, { … })` | a regular expression |
| `minDate`, `maxDate` | | dates |

Every rule in the solution has a `message`, and that is not just style. A built-in error has only
a `kind` unless you give it a message. Checked: `required(p.email)` with no options produced an
error with `kind: 'required'` and **no** `message`. A component that prints `error.message`
would print nothing.

Other rules change a field's state rather than its errors (type definitions): `disabled(path,
…)`, `hidden(path, …)` and `readonly(path, …)`. They take a condition, so "the company field is
hidden unless the user is a business" is one line in the schema. (`hidden` does not remove the
field from the page; you do that with `@if (!form.company().hidden())`. It removes it from
`valid`, `touched` and `dirty`.)

### Errors per field

An error is a plain object: `{ kind, message }`. (The form also adds `fieldTree`, the field it
belongs to.) `kind` is the machine-readable part, `'required'`, `'pattern'` or your own
`'mismatch'`; `message` is for the human.

The solution shows errors with a small shared component, so every field shows them the same way
(`src/app/shared/field-errors.ts`):

```ts
// Shows a field's errors, but only after the user has touched it (left it, or tried to submit).
// Errors on an untouched field would shout at people before they had a chance to type.
@Component({
  selector: 'uacs-field-errors',
  templateUrl: './field-errors.html',
})
export class FieldErrors {
  readonly field = input.required<FieldState<unknown>>();
  /** The id the input points to with aria-describedby, so screen readers announce the errors. */
  readonly id = input.required<string>();
}
```

`src/app/shared/field-errors.html`:

```html
<div [id]="id()" class="field-errors" aria-live="polite">
  @if (field().touched()) {
    @for (error of field().errors(); track error.kind) {
      <p class="error">{{ error.message }}</p>
    }
    @if (field().pending()) {
      <p class="hint">Checking…</p>
    }
  }
</div>
```

and each field uses it like this (`registration.html`):

```html
<label for="reg-email">Email</label>
<input id="reg-email" type="email" [formField]="form.email" autocomplete="email" aria-describedby="reg-email-errors" />
<uacs-field-errors [field]="form.email()" id="reg-email-errors" />
```

- The input gets **`form.email`** (the field); `FieldErrors` gets **`form.email()`** (its state).
- `track error.kind`: no field in these forms has two rules of the same kind, so the kind is a
  good identity. (Two `pattern` rules on one field would give two errors of kind `'pattern'`;
  track by `error.message` then.)
- **`aria-describedby`** links the input to the error text by id. A screen reader reads the
  errors when the input gets focus, not just the label. `aria-live="polite"` announces new errors
  when they appear. [Class 22](Class22-QualityAndReview.md) returns to accessibility.
- Every input has a real `<label for>`. A `placeholder` is not a label: it disappears as soon as
  the user types, and many screen readers do not treat it as the field's name.

### Show errors after the user has touched the field

The `@if (field().touched())` line is the whole policy. Imagine the alternative: you open a
registration page and six red messages are already there, before you have typed anything. It
feels like being told off for something you have not done yet. Waiting until the user **leaves**
a field gives them a chance to finish typing.

And when the user presses Register on an empty form? Then every problem should appear at once.
Submitting marks all fields as touched, so all six messages show. The first behaviour test checks
the "nothing before" half, and the second checks the "everything after submit" half
(`src/app/registration/registration.behaviour.ts`):

```ts
it('shows no errors before the user has done anything', () => {
  expect(messages()).toEqual([]);
});

it('submitting an empty form shows every problem, and sends nothing', async () => {
  await submit();
  expect(messages()).toEqual([
    'Enter your name.',
    'Choose a username.',
    'Enter your email address.',
    'Enter your city.',
    'Choose a password.',
    'Type the password again.',
  ]);
  expect(input('Name').classList).toContain('ng-invalid');
});
```

### CSS classes: `ng-invalid` only if you ask

The last line of that test expects the class `ng-invalid` on the input. Template-driven and
reactive forms **always** add the classes `ng-valid` / `ng-invalid`, `ng-touched` /
`ng-untouched`, `ng-dirty` / `ng-pristine` and `ng-pending` to every control. Countless
stylesheets rely on them, for example "red border on an invalid field the user has left".

Signal Forms add **no** classes by default. Checked: with no configuration, the email input's
`class` attribute stayed empty after typing, while the reactive version's input had
`ng-touched ng-dirty ng-valid`.

The solution asks for them in `src/app/app.config.ts`:

```ts
// Signal Forms add no CSS classes by themselves. This asks for the same ng-invalid,
// ng-touched… classes the older form APIs always added, so one stylesheet fits both
// versions of exercise 1 (see styles.css).
provideSignalFormsConfig({ classes: NG_STATUS_CLASSES }),
```

`provideSignalFormsConfig` is from `@angular/forms/signals`; `NG_STATUS_CLASSES` is from
`@angular/forms/signals/compat`, the part of the package meant for moving from the older APIs.
`classes` is a map from a class name to a function of the field, so you could just as well define
your own, for example `{ 'is-error': (f) => f.state().invalid() && f.state().touched() }`
(checked: an invalid field got the class `is-error` after it was left). The
global stylesheet then has one rule for both versions of the form (`src/styles.css`):

```css
input.ng-invalid.ng-touched, textarea.ng-invalid.ng-touched { border: 2px solid #b00020; }
```

### Custom and cross-field rules: `validate`

For anything the built-ins cannot say, write a function:

```ts
validate(p.confirmPassword, ({ value, valueOf }) =>
  value() !== '' && value() !== valueOf(p.password)
    ? { kind: 'mismatch', message: 'The passwords do not match.' }
    : null,
);
```

- `validate(path, fn)`: the rule belongs to `confirmPassword`, so its error appears **under the
  confirmation field**, where the user is looking.
- The function receives a context object. `value` is a signal with this field's value.
  `valueOf(otherPath)` reads **another field's** value. (The context also has `state`, this
  field's state, and `fieldTree`.)
- It returns an error object, or `null` for "no problem". (It may also return a list of errors.)
- Because the rule reads both values, it runs again when **either** changes. Fix the first
  password, and the mismatch message under the second disappears. The behaviour test "compares
  the two passwords (a cross-field rule)" checks both directions.
- `value() !== ''`: an empty confirmation is already reported by `required`. Without this
  check, the user would see two messages for one problem.

There is also `validateTree`, for a rule that wants to put errors on several fields at once.

### Async rules: `validateHttp` and `debounce`

"Is this username taken?" can only be answered by the server. json-server answers
`GET /users?username=Bret` with a list: one user if taken, empty if free. (The match is exact,
so `bret` would not match `Bret`.) The solution adds this rule in the component, not in the
schema file, because it needs the server (`registration.ts`):

```ts
// 1.4: is the username free? Asking the server is an async rule. validateHttp makes an
// httpResource, so an outdated check is cancelled (switchMap, built in: Lecture 10).
// debounce waits for a pause in typing before the value reaches the model at all.
debounce(p.username, 300);
validateHttp(p.username, {
  request: ({ value }) =>
    /^[a-zA-Z0-9_]{3,15}$/.test(value()) ? { url: `${API}/users`, params: { username: value() } } : undefined,
  onSuccess: (matches: unknown[]) =>
    matches.length > 0 ? { kind: 'taken', message: 'That username is already taken.' } : null,
  onError: () => null,    // if the check itself fails, do not block the user; the server decides
});
```

- **`request`** returns the same kind of request object as `httpResource` in
  [Lecture 10](../../Lecture10/Materials/Class20-AngularObservables.md#httpresource--an-http-request-as-a-resource):
  a URL and `params`. Returning `undefined` means "do not ask", here when the format is wrong
  anyway. Why ask the server about `a b`, which `pattern` already rejects?
- **`onSuccess`** turns the answer into an error or `null`.
- **`onError`** decides what a **failed check** means. Here: let the user continue. The check
  is a convenience; the server has the final say when the user registers.
- While the request is open, the field is **`pending`**, and `FieldErrors` shows "Checking…".
- `validateHttp` uses an `httpResource` underneath. When the username changes while a check is
  running, the old request is cancelled and a new one starts: Lecture 10's `switchMap`
  behaviour, without writing `switchMap`.

**`debounce(p.username, 300)`** delays the value on its way from the input to the model until
the user stops typing for 300 ms. Without it, typing `Antonette` would start a request for every
letter from the third on (`Ant`, `Anto`, …: seven requests, each cancelling the one before). In the type definitions, the delay lasts "until either the field is
touched, or the most recently debounced update resolves". In other words, **leaving the field
releases the value immediately**. Checked by a test: blurring the field sent the username request
straight away, without waiting the 300 ms. That is what you want: when the user tabs to the next
field, the check should start now. `debounce` also accepts `'blur'` (wait until the user leaves).

While the debounce waits, `controlValue()` (what the input shows) is ahead of `value()` (what
the model has). The type definitions describe `controlValue` as "not subject to debouncing";
that is what it is for.

---

## 4. Submitting (slide 6)

### `submission` in `form()`, and `<form [formRoot]>`

What should happen on submit is part of the form's options (`registration.ts`):

```ts
{
  // What <form [formRoot]> does on submit, but only when every rule passes.
  submission: {
    action: async () => {
      try {
        const user = await firstValueFrom(this.api.register(this.model()));
        this.registered.set(user);
        this.form().reset({ ...emptyRegistration });
        return undefined;
      } catch {
        // An error without a field lands on the form itself (shown above the button).
        return { kind: 'server', message: 'Registration failed. Is the server running (npm run api)?' };
      }
    },
  },
}
```

and the template connects the `<form>` element to the field tree:

```html
<form [formRoot]="form" class="stacked">
  …
  <button type="submit" [disabled]="form().submitting()">
    {{ form().submitting() ? 'Registering…' : 'Register' }}
  </button>
</form>
```

`FormRoot` (from `@angular/forms/signals`, in the component's `imports`) does three things,
according to its type definitions:

1. sets **`novalidate`** on the `<form>`, so the browser's own validation bubbles do not compete
   with your messages (checked in the DOM);
2. listens for **`submit`** and calls `preventDefault()`, so the page does not reload;
3. calls **`submit()`** on the form with the `submission` options.

So there is no `(submit)` handler and no `save()` method. The button is an ordinary
`type="submit"`, which means pressing Enter in any field submits too.

### Submit only a valid form

`submit()` (which `FormRoot` calls for you; you can also call it yourself as
`submit(form, { action })` or `submit(form, action)`) does this:

1. **marks every field as touched**, so every error becomes visible (section 3);
2. if the form has errors, it **does not run the action** and resolves to `false`;
3. otherwise it sets `submitting()` to `true`, runs the action, puts the errors the action
   returns onto the fields, and sets `submitting()` back to `false`.

It returns a `Promise<boolean>`: `true` if the action ran and returned no errors. Checked with a
temporary test: an empty form gave `false`, the action never ran, and both fields were touched
afterwards.

One detail you would not guess: **a pending check does not block submission by default.** The
submission option `ignoreValidators` (type definitions) is `'pending'` by default, meaning
"submit if nothing is invalid, even if something is still being checked". Checked: with a
username check still open, `submit` ran the action and returned `true`; with
`ignoreValidators: 'none'` it returned `false` and did not run it. The default is reasonable when
the server checks again anyway (two people can register "ana" at the same moment), but a
registration form should not send a name it has not finished checking. So the solution says
`ignoreValidators: 'none'` in `registration.ts`, and a behaviour test checks it.

### Disable the button while saving

```html
<button type="submit" [disabled]="form().submitting()">
  {{ form().submitting() ? 'Registering…' : 'Register' }}
</button>
```

A request takes time. Without this, an impatient double click sends **two** registrations.
`submitting()` is `true` for exactly as long as the action runs, so the button is disabled and
says what is happening. The text change matters too: a grey button with no explanation looks
broken.

Signal Forms also protect you if the button is not disabled: **concurrent submits are refused**.
While one submission runs, another `submit()` resolves to `false` straight away without running
the action (type definitions; checked in a temporary test). Still disable the button: the user
deserves to see that something is happening.

Compare the reactive version in section 7, where `submitting` is a hand-made signal, set in a
`try`/`finally`.

### Show success, or put server errors back on the fields

The action returns a **`TreeValidationResult`**: `undefined` (or `null`, or an empty list) for
success, or one or more errors.

- An error **with** a `fieldTree` lands on that field. A temporary test returned
  `[{ fieldTree: f.username, kind: 'server', message: 'Username already taken' }]`; afterwards
  `f.username().errors()` contained that message, and `submit` resolved to `false`. This is how
  a server's "username taken" or "email already registered" goes back under the right input.
- An error **without** a `fieldTree` lands on the field that was submitted, here the whole
  form. The template shows the form's own errors above the button:

```html
@for (error of form().errors(); track error.kind) {
  <p role="alert" class="error">{{ error.message }}</p>
}
```

`form().errors()` holds the form's **own** errors only, not those of its fields
(`errorSummary()` would include them all). `role="alert"` makes a screen reader announce the
message immediately.

On success, the action shows a welcome message (`this.registered.set(user)`, rendered with
`role="status"`) and empties the form with `reset({ ...emptyRegistration })`. `reset` with a
value does two jobs: it sets the model, and it makes every field untouched and pristine again.
Setting the model alone would leave every field touched, so the empty form would immediately
show six "required" messages. The behaviour test checks the outcome: after a successful
registration, the Name input is empty **and** there are no messages.

The action uses `firstValueFrom`
([Class 19](../../Lecture10/Materials/Class19-Observables.md)) to turn the `HttpClient`
observable into a promise, so that `await` and `try`/`catch` work. The `catch` turns any failure
into a sentence for the user, as in
[Lecture 10](../../Lecture10/Materials/Class20-AngularObservables.md#7-errors-slide-9).

### Testing a submission

The behaviour tests submit the way a user does: they dispatch a real `submit` event on the
`<form>` and let `FormRoot` do the rest. Two timing facts were learned the hard way while
writing them (`registration.behaviour.ts`):

- **`fixture.whenStable()` waits for an open `validateHttp` request.** Since only the test can
  answer it (with `HttpTestingController`), calling `whenStable()` while the check is open would
  wait forever. So the tests answer the username check first (`answerUsernameCheck`), and use a
  smaller `settle()` helper while typing.
- **`whenStable()` does not wait for the code after `await` inside the action.** After the test
  answers the `POST`, the rest of the action (`registered.set`, `reset`) runs a few promise steps
  later. The tests wait about 10 ms (`afterSubmit`) before checking the page.

Class 22 has more on writing tests like these.

---

## 5. Saving data (slide 7)

### Reads: `httpResource`

Exercise 2 edits a post. The page reads the post exactly as in Lecture 10, with an
`httpResource` and a `parse` function that checks the shape and maps it to the client model
(`src/app/posts/post-edit.ts`):

```ts
/** From the route, /posts/:id/edit (Lecture 09's withComponentInputBinding). */
readonly id = input.required<string>();

protected readonly post = httpResource(() => `${API}/posts/${this.id()}`, { parse: parsePost });
```

The `id` comes from the URL as an input
([Class 18](../../Lecture09/Materials/Class18-Routing.md#withcomponentinputbinding--parameters-as-component-inputs)),
and the resource reloads whenever it changes. The template handles the states from Lecture 05:

```html
@if (post.isLoading()) {
  <p role="status">Loading the post…</p>
} @else if (post.error()) {
  <p role="alert" class="error">Post {{ id() }} could not be loaded ({{ post.statusCode() ?? 'no answer' }}).</p>
} @else {
  <form [formRoot]="form" class="stacked"> … </form>
  <p class="hint">{{ dirty() ? 'You have unsaved changes.' : 'No changes.' }}</p>
}
```

`/posts/999/edit` shows "Post 999 could not be loaded (404)." instead of an empty form (tested).

### The form edits a copy: `linkedSignal`

The form needs a **writable** model. The loaded post is not writable (it is the resource's
value), and it is not even there at first. The solution uses `linkedSignal`
([Class 16](../../Lecture08/Materials/Class16-Signals.md#writable-but-reset-when-its-source-changes)):

```ts
// The form edits a COPY of the loaded post. linkedSignal (Lecture 08) resets the copy whenever
// a new post arrives, and can still be written to by the form in between.
protected readonly model = linkedSignal<PostChanges>(() => {
  const post = this.post.hasValue() ? this.post.value() : null;
  return post === null ? { ...emptyPost } : { title: post.title, body: post.body, likes: post.likes };
});

protected readonly form = form(this.model, (p) => apply(p, postSchema), { submission: { … } });
```

This is precisely the job `linkedSignal` exists for: a value that is **derived** (from the
loaded post) but also **writable** (by the form).

- With `signal(…)`, you would have to copy the post into it at the right moment, by hand, and
  again whenever the id changes. In a field initializer the post has not arrived yet, so a
  `signal` would be stuck with the empty value.
- With `computed(…)`, the form could not write to it at all.
- `linkedSignal` starts with the empty post, resets to the loaded post when it arrives, and
  accepts the user's edits in between.

And because the model is set from code, not by the user, the form is **not dirty** after loading
(section 2). The first edit-page test checks exactly that: the title and likes are in the
inputs, Save is disabled, and the page says "No changes."

The model, `PostChanges` in `src/app/data/models.ts`, has only what the form can change: `title`,
`body` and `likes: number`. Its rules are in their own schema (`src/app/posts/post-schema.ts`):

```ts
export const postSchema = schema<PostChanges>((p) => {
  required(p.title, { message: 'A post needs a title.' });
  minLength(p.title, 5, { message: 'Use at least 5 characters.' });
  maxLength(p.title, 120, { message: 'Keep it under 120 characters.' });

  required(p.body, { message: 'Write something.' });
  maxLength(p.body, 2000, { message: 'Keep it under 2000 characters.' });

  // likes is a number in the model, and an <input type="number"> edits it as a number.
  min(p.likes, 0, { message: 'Likes cannot be negative.' });
});
```

### Writes: `HttpClient` post, put, delete

A write is a one-off action, not state, so it is an `HttpClient` call in a small service, as in
Lecture 10 (`src/app/data/post-api.ts`):

```ts
// Reads are httpResources in the components; writes are one-off HttpClient calls (Lecture 10).
@Service()
export class PostApi {
  readonly #http = inject(HttpClient);

  /** PATCH sends only what changes; the answer is the whole saved post. */
  update(id: string, changes: PostChanges): Observable<Post> {
    return this.#http.patch<unknown>(`${API}/posts/${id}`, toPostPatchDto(changes)).pipe(map(parsePost));
  }
}
```

`PATCH` changes **some** fields of an item; `PUT` replaces the **whole** item
([Lecture 05](../../Lecture05/Materials/Class10-WebapiFetch.md#put-patch-and-delete)). The form
only knows title, body and likes, so `PATCH` is the honest choice. A `PUT` means "here is the
whole new item", so one with only those three fields asks the server to drop `userId` and
`publishedAt`.

### Mapping in both directions

Lecture 10 mapped the server's shape to the client's on the way **in**. Forms send data **out**,
so `src/app/data/dto.ts` now has functions for the other direction:

```ts
/** PATCH /posts/{id}: only the fields that change, in the server's conventions. */
export interface PostPatchDto {
  readonly title: string;
  readonly body: string;
  readonly likes: string;    // the database keeps likes as text
}

export function toPostPatchDto(changes: PostChanges): PostPatchDto {
  return { title: changes.title.trim(), body: changes.body.trim(), likes: String(changes.likes) };
}
```

The form works with `likes: number`, the database stores text (the same `"100"` as in
Lecture 10). The conversion happens in one place, at the border. The test checks the request
body: `{ title: 'A better title', body: 'Some text.', likes: '7' }`.

The registration form maps too, and this mapping **leaves something out on purpose**:

```ts
/** POST /users. No id (the server chooses), and no password: see toNewUserDto. */
export type NewUserDto = Omit<UserDto, 'id'>;

/**
 * The password is deliberately NOT sent. json-server would store it in plain text in a JSON
 * file that anyone can GET. A real backend receives it over HTTPS and stores only a hash
 * (Lecture 12). The form still checks it, because that part is the client's job.
 */
export function toNewUserDto(registration: Registration): NewUserDto {
  return {
    name: registration.name.trim(),
    username: registration.username.trim(),
    email: registration.email.trim(),
    address: { city: registration.city.trim() },
    company: { name: '' },
  };
}
```

json-server is not a real backend. Everything you `POST` is written into `server/db.json`, and
`GET /users` returns it to anyone who asks. A password sent there would be readable by everyone,
in plain text. A real backend (your Spring Boot course, and Lecture 12) receives the password over
HTTPS, stores only a **hash**, and never sends it back. The behaviour test "registers a valid
user, without sending the password, and clears the form" checks the exact body of the `POST`,
so a password field in it would fail the test.

There is no `id` either: json-server generates a random string id and ignores any id you send
(Lecture 10). `UserApi.register` then maps the answer back with `parseUser`, so the component
only ever sees a `User` (`src/app/data/user-api.ts`):

```ts
/** POST /users with the server's shape; the answer comes back as the client model. */
register(registration: Registration): Observable<User> {
  return this.#http.post<unknown>(`${API}/users`, toNewUserDto(registration)).pipe(map(parseUser));
}
```

### Reload, or update the local state

After a successful write, what you show must match the server again. There are two ways:

- **Reload**: ask the server again. Lecture 10's posts page called `posts.reload()` after each
  add and delete. Simple and always correct, at the cost of one more request.
- **Update locally**: the server already answered with the saved item, so put it into your
  state. An `httpResource` is writable for this: it has `set()` and `update()` (type
  definitions: `HttpResourceRef<T> extends WritableResource<T>`).

The edit page does neither, because it **leaves**. After saving it navigates to `/posts`, whose
`PostList` component is created fresh, with a new `httpResource` that loads the list again
(the save test answers that request). Leaving the page is a reload for free.

### Optimistic updates: show first, roll back on error

Everything above is **pessimistic**: wait for the server, then show the result. For small,
frequent actions like a "like" button, waiting feels slow. An **optimistic** update shows the
result **immediately** and undoes it if the server says no. An illustration, not in the
solution:

```ts
// Illustration: an optimistic like
protected async like(): Promise<void> {
  const before = this.likes();
  this.likes.set(before + 1);                       // 1. show it now
  try {
    await firstValueFrom(this.api.like(this.id())); // 2. tell the server
  } catch {
    this.likes.set(before);                         // 3. it failed: roll back
    this.error.set('Your like was not saved.');     //    and say so
  }
}
```

The rule of thumb: be optimistic when failure is rare and cheap to undo (a like, a checkbox),
and pessimistic when it is not (a registration, a payment). Never be optimistic silently: if the
rollback happens, tell the user.

---

## 6. Unsaved changes (slide 8)

### `dirty` — has the user changed anything?

`form().dirty()` is `true` once the user has changed any field. The edit page exposes it as a
`computed`:

```ts
readonly dirty = computed(() => this.form().dirty());
```

Remember what "dirty" means here (section 2): **the user changed something**. Typing a
title and then typing the old title back still counts as dirty (checked). Lecture 09's `TodoEdit`
computed its own `dirty` by comparing the draft with the stored text, which does notice "changed
back". Both are reasonable; know which one you have.

### Save only when there is something to save

```html
<button type="submit" [disabled]="form().submitting() || !dirty()">
  {{ form().submitting() ? 'Saving…' : 'Save' }}
</button>
```

Disabled while saving (no double save, section 4), and disabled when nothing has changed
(nothing to send).

### `canDeactivate` guard (Lecture 09)

The guard is Lecture 09's guard: it does not care which component it protects, only that the
component can say whether it is dirty (`src/app/shared/unsaved-changes.ts`):

```ts
// Lecture 09's guard (exercise 5 there), copied unchanged: it works for any component that can
// tell whether it has unsaved changes. With Signal Forms, that is computed(() => form().dirty()).
export interface HasUnsavedChanges {
  readonly dirty: Signal<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component.dirty() || confirm('You have unsaved changes. Leave this page anyway?');
```

The edit page provides `readonly dirty = computed(() => this.form().dirty())`, and that is all
the guard needs.
It is registered on the route (`src/app/app.routes.ts`):

```ts
{
  path: 'posts/:id/edit',
  loadComponent: () => import('./posts/post-edit').then((m) => m.PostEdit),
  canDeactivate: [unsavedChangesGuard],
  title: 'Edit a post (2)',
},
```

This is the payoff of a reusable guard: the forms changed from a hand-made draft signal to
Signal Forms, and the guard did not need to know.

### Reset **before** you navigate

The save action (`post-edit.ts`):

```ts
action: async () => {
  try {
    await firstValueFrom(this.api.update(this.id(), this.model()));
    // Saved: what is in the form is now what is on the server, so it is no longer dirty.
    // Reset first, THEN navigate, or the guard would ask about changes that are saved.
    this.form().reset(this.model());
    this.saved.set(true);
    await this.router.navigate(['/posts']);
    return undefined;
  } catch {
    return { kind: 'server', message: 'Saving failed. Is the server running (npm run api)?' };
  }
},
```

Follow what happens if you swap the two lines. The save succeeds; the form is still dirty,
because `dirty` means "the user changed something", and saving does not undo that. `navigate`
runs the guard; the guard sees `dirty()` and asks "You have unsaved changes. Leave anyway?",
about changes that are already saved. A user who answers "Cancel" stays on the page and wonders
whether the save worked.

`reset(this.model())` says "what is in the form now is the saved state": every field becomes
pristine and untouched, and the guard lets the navigation through. The test "saves with PATCH in
the server shape, then leaves without asking" checks that `confirm` is **never** called and the
URL ends up `/posts`. Its sibling, "asks before leaving with unsaved changes, and stays if you say
no", checks the other side.

### `beforeunload` for closing the tab

The guard only runs for navigations **inside** the app. Closing the tab, reloading, or typing a
new address leaves the app entirely; the router is never asked. For that the browser has the
`beforeunload` event. The solution listens to it in the component's `host` object (the course's
`CLAUDE.md` says to use `host` instead of `@HostListener`):

```ts
@Component({
  selector: 'uacs-post-edit',
  imports: [FormRoot, FormField, FieldErrors, RouterLink],
  templateUrl: './post-edit.html',
  // Closing the tab or reloading skips the router, so the guard cannot ask. The browser's own
  // beforeunload event can (it shows its own generic question; the text cannot be changed).
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class PostEdit implements HasUnsavedChanges {
  // …
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }
}
```

- `window:beforeunload` listens on `window`, not on the component's element. The listener is
  removed when the component is destroyed, so only the edit page warns.
- `event.preventDefault()` asks the browser to show its "Leave site?" dialog. The browser shows
  **its own** generic text; a custom message is ignored by all current browsers, because pages
  once abused it.
- Only warn when `dirty()`. A page that always asks "are you sure?" teaches users to click
  "Leave" without reading.

---

## 7. Reactive forms you will meet (slide 9)

### The same form, as an AI assistant writes it

`src/app/legacy/registration-reactive.ts` is exercise 1's registration form, written the way an
AI assistant typically writes it today: with reactive forms. It shows the same messages and
passes the same eight tests. Read it next to the Signal Forms version.

```ts
@Component({
  selector: 'uacs-registration-reactive',
  imports: [ReactiveFormsModule],
  templateUrl: './registration-reactive.html',
})
export class RegistrationReactivePage {
  private readonly api = inject(UserApi);
  private readonly http = inject(HttpClient);

  protected readonly registered = signal<User | null>(null);
  protected readonly serverError = signal('');
  protected readonly submitting = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: ['', Validators.required],
      username: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9_]{3,15}$/)], [usernameAvailable(this.http)]],
      email: ['', [Validators.required, Validators.email]],
      city: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8), hasDigit]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );
  // …
}
```

### `FormGroup`, `FormControl`, `FormArray`

- `FormBuilder.group({ … })` creates a **`FormGroup`**; each entry becomes a **`FormControl`**.
  The array for each control is `[initial value, sync validators, async validators]`.
- **`.nonNullable`** makes `reset()` go back to the initial value (`''`) instead of `null`. Without
  it, every control's type is `string | null`. You will see both in older code.
- A **`FormArray`** is a list of controls, for "add another phone number" forms. (In Signal Forms,
  the model simply has an array, and `applyEach` gives each item its rules.)
- The state is read as properties: `this.form.invalid`, `control.touched`, `control.pending`,
  `this.form.getRawValue()`.

The template connects inputs by name (`src/app/legacy/registration-reactive.html`):

```html
<form [formGroup]="form" (ngSubmit)="register()" novalidate class="stacked">
  <label for="rr-username">Username</label>
  <input id="rr-username" formControlName="username" autocomplete="username" aria-describedby="rr-username-errors" />
  <div id="rr-username-errors" class="field-errors" aria-live="polite">
    @for (message of messagesFor('username'); track message) {
      <p class="error">{{ message }}</p>
    }
    @if (form.controls.username.pending) {
      <p class="hint">Checking…</p>
    }
  </div>
  …
  <button type="submit" [disabled]="submitting()">{{ submitting() ? 'Registering…' : 'Register' }}</button>
</form>
```

`formControlName="username"` is a **string**. Misspell it and you find out at run time, not at
compile time. `[formField]="form.username"` is checked by the compiler.

### `Validators`

Built-in validators are functions from `Validators`: `required`, `email`, `minLength`,
`pattern`, …. A failing validator reports an **error key**, not a message: `{ required: true }`,
`{ minlength: { requiredLength: 8, actualLength: 5 } }`. So the messages have to live
somewhere else. Here, a table from keys to texts:

```ts
/** Error keys → messages, in the order they should be shown. */
const MESSAGES: Record<string, Record<string, string>> = {
  name: { required: 'Enter your name.' },
  username: { required: 'Choose a username.', pattern: 'Use 3–15 letters, digits or _.', taken: 'That username is already taken.' },
  email: { required: 'Enter your email address.', email: 'That does not look like an email address.' },
  city: { required: 'Enter your city.' },
  password: { required: 'Choose a password.', minlength: 'Use at least 8 characters.', digit: 'Use at least one digit.' },
  confirmPassword: { required: 'Type the password again.' },
};
```

Note `minlength` in lower case, while the validator is `Validators.minLength`. Mixing those up is
a classic bug that shows no message at all. In Signal Forms, the message is written next to the
rule, and there is no second table to keep in sync.

A custom validator is a function from a control to errors or `null`:

```ts
/** A custom rule on one control. (A second Validators.pattern would report the same 'pattern' key twice.) */
const hasDigit: ValidatorFn = (control) =>
  control.value === '' || /\d/.test(control.value) ? null : { digit: true };
```

The comment explains why it is not just `Validators.pattern(/\d/)`: every pattern rule reports
the same key, `pattern`, so a message table keyed by error kind cannot tell two of them apart. A
custom validator with its own key (`digit`) can have its own message. The Signal Forms schema
simply writes `pattern(p.password, /\d/, { message: 'Use at least one digit.' })`: the message
travels with the rule, so there is no key to invent.

### Cross-field rules: the group validator

```ts
/** A rule on the GROUP, because it needs two controls. Reactive forms have no other way to see a sibling. */
const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return confirm !== '' && password !== confirm ? { mismatch: true } : null;
};
```

A control's validator only sees its own control, so a rule about two fields goes on their
**parent**. The error then belongs to the **group**, not to `confirmPassword`, so the component
needs extra code to show it under the right input:

```ts
/** The messages to show under a control: only once it has been touched. */
protected messagesFor(name: keyof typeof MESSAGES): string[] {
  const control = this.form.get(name)!;
  if (!control.touched) return [];
  const messages = Object.entries(MESSAGES[name]!)
    .filter(([key]) => control.hasError(key))
    .map(([, message]) => message);
  if (name === 'confirmPassword' && this.form.hasError('mismatch')) messages.push('The passwords do not match.');
  return messages;
}
```

Compare `validate(p.confirmPassword, ({ value, valueOf }) => …)`: the rule sits on the field
whose error it is, and reads the other field with `valueOf`.

### Async validators: `timer` + `switchMap`

```ts
/** An async rule: wait for a pause (timer), then ask the server. Reactive forms cancel the previous one. */
function usernameAvailable(http: HttpClient): AsyncValidatorFn {
  return (control): Observable<ValidationErrors | null> =>
    timer(300).pipe(
      switchMap(() => http.get<unknown[]>(`${API}/users`, { params: { username: control.value } })),
      map((matches) => (matches.length > 0 ? { taken: true } : null)),
    );
}
```

This is Lecture 10's RxJS put to work
([A search box](../../Lecture10/Materials/Class20-AngularObservables.md#6-a-search-box-slide-8)).
An async validator returns an observable. On every change, reactive forms unsubscribe from the
previous validator's observable, which cancels it. `timer(300)` therefore acts as a debounce:
if the user types again within 300 ms, the timer is cancelled before any request is sent.
`switchMap` then turns "the pause is over" into the request. In Signal Forms, `debounce` and
`validateHttp` do the same job without any RxJS.

In this zoneless, OnPush app, the async validator's result (the "taken" message) appeared on
screen without any extra code (seen in the browser, and checked by the shared test).

### Submitting by hand: `markAllAsTouched`

```ts
protected async register(): Promise<void> {
  this.form.markAllAsTouched();
  if (this.form.invalid || this.form.pending || this.submitting()) return;
  this.submitting.set(true);
  this.serverError.set('');
  try {
    const user = await firstValueFrom(this.api.register(this.form.getRawValue()));
    this.registered.set(user);
    this.form.reset();
  } catch {
    this.serverError.set('Registration failed. Is the server running (npm run api)?');
  } finally {
    this.submitting.set(false);
  }
}
```

Every line here is something `submit()` does for you in Signal Forms: mark all as touched, stop
on errors, refuse a second submission, track `submitting`, and put a server error somewhere. This version also
refuses to submit while the username check is **pending** (`this.form.pending`). The Signal
Forms version does the same only because it says `ignoreValidators: 'none'`; with the default it
would submit (section 4). The first seven behaviour tests did not cover that case, and both
versions passed them while behaving differently. An eighth test now checks it, which is a good
reminder that "the tests pass" only means "the behaviour we tested is the same".

### `valueChanges` — an observable (Lecture 10)

Every `FormControl` and `FormGroup` has `valueChanges` (and `statusChanges`), observables that
emit on every change. In older code you will see things like
`this.form.controls.username.valueChanges.pipe(debounceTime(300), …).subscribe(…)`. Read them
with Lecture 10's rules: who unsubscribes? (`takeUntilDestroyed`, `toSignal`, or a leak.) In
Signal Forms, the same thing is a signal: `computed(() => this.model().username)`.

### Most existing Angular code uses these

So, to repeat section 1: you will **read** reactive forms for years. When an assistant gives you
one, translate it. This table is the dictionary for exercise 1.6:

| Reactive forms | Signal Forms |
|---|---|
| `FormBuilder.nonNullable.group({ name: ['', …] })` | `form(signal({ name: '' }), schema)` |
| the `FormGroup` holds the data | your signal holds the data |
| `[formGroup]="form"` + `(ngSubmit)="register()"` | `[formRoot]="form"` + `submission: { action }` |
| `formControlName="name"` (a string) | `[formField]="form.name"` (checked by the compiler) |
| `Validators.required` | `required(p.name, { message })` |
| `Validators.minLength(8)`, `Validators.pattern(…)`, `Validators.email` | `minLength(p.x, 8, …)`, `pattern(p.x, …)`, `email(p.x, …)` |
| custom `ValidatorFn` returning `{ digit: true }` | `validate(p.x, ({ value }) => …)`, or another `pattern` with its own message |
| group validator + `group.get('…')` | `validate(p.confirm, ({ valueOf }) => …)` on the field itself |
| `AsyncValidatorFn` with `timer(300)` + `switchMap` | `debounce(p.x, 300)` + `validateHttp(p.x, { request, onSuccess, onError })` |
| `control.errors` keys + a separate messages table | `{ kind, message }` objects |
| `control.touched`, `form.invalid` (properties) | `form.x().touched()`, `form().invalid()` (signals) |
| `form.markAllAsTouched()` before submitting | done by `submit()` |
| a hand-made `submitting` signal + `try`/`finally` | `form().submitting()` |
| `serverError` signal | errors returned from the action, shown by `form().errors()` |
| `form.reset()` | `form().reset(value)` |
| `valueChanges` (an observable) | the model signal, or `computed` |
| `ng-invalid` classes added always | `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })` |

### Why the same tests fit both

`src/app/registration/registration.behaviour.ts` contains eight tests, written **once** as a
function and run against **both** components. That is 16 tests:

```ts
// registration.spec.ts
registrationBehaviour('Signal Forms', RegistrationPage);

// legacy/registration-reactive.spec.ts
// The same tests as the Signal Forms version: they describe behaviour, not implementation.
registrationBehaviour('reactive forms', RegistrationReactivePage);
```

They can, because they only use what a **user** can see and do. They find inputs by their label
text, type, leave the field, submit the form, and read the messages on the screen:

```ts
const input = (label: string) => {
  const labelElement = [...page.querySelectorAll('label')].find((l) => l.textContent?.trim() === label);
  return page.querySelector<HTMLInputElement>(`#${labelElement!.htmlFor}`)!;
};
```

No test mentions `FormGroup`, `form()`, `Validators` or `validate`. That is what makes exercise
1.6 safe: translate the reactive version to Signal Forms, and if the 16 tests stay green, the
user cannot tell the difference. (Finding inputs by their label also fails the tests if a label
is missing or wrongly connected: a small accessibility check for free.) Class 22 builds on this
idea.

---

## 8. Common mistakes

1. **Showing errors before the field is touched.** Six red messages on an empty page tell the
   user off before they have done anything. Show errors after `touched()`; `submit()` marks
   everything touched, so the empty-submit case is covered.
2. **A placeholder instead of a label.** It disappears when the user types, and many screen
   readers do not use it as the field's name. Use `<label for>`, and link the errors with
   `aria-describedby`.
3. **Rules without messages.** A built-in error has only a `kind` unless you give it a
   `message`. `{{ error.message }}` then prints nothing.
4. **Calling a schema like a function.** `registrationSchema(p)` does not work: a `Schema` is an
   object. Use `apply(p, registrationSchema)`, or pass it to `form()` directly.
5. **Expecting `ng-invalid` and `ng-touched` from Signal Forms.** They add no classes unless you
   configure them with `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })`. Without that,
   a stylesheet copied from a reactive-forms project silently does nothing.
6. **Confusing `form.name` and `form.name()`.** `[formField]` takes the field (`form.name`);
   reading state needs the call (`form.name().errors()`).
7. **`valid()` and `!invalid()` as the same thing.** While a check is pending, both `valid()`
   and `invalid()` are `false`.
8. **Expecting a pending check to block submission.** By default it does not
   (`ignoreValidators: 'pending'`). Use `'none'` if the form must wait, and let the server check
   again either way.
9. **Forgetting to disable Submit while submitting.** A double click sends two requests (or, in
   Signal Forms, quietly drops the second click). Bind `[disabled]="form().submitting()"` and
   change the button's text.
10. **`signal()` instead of `linkedSignal()` for an edit copy.** A `signal` initialised in a
    field initializer holds the empty value forever: the post has not arrived yet, and nothing
    copies it in later. `linkedSignal` resets whenever the loaded data changes.
11. **Navigating before `reset()`.** After saving, the form is still dirty, so the
    unsaved-changes guard asks about changes that are already saved. Reset first.
12. **Only a guard, no `beforeunload`.** Closing the tab skips the router. And the reverse:
    `beforeunload` that always warns, or that tries to set its own text (ignored).
13. **`PUT` with a partial object.** The server replaces the whole item, and the fields the form
    did not know about are gone. Send `PATCH`.
14. **Sending the password to json-server.** It ends up in plain text in a JSON file that anyone
    can `GET`. Map the form to the server's shape without it; a real backend stores only a hash.
15. **Sending the form's model as-is.** The form's shape is the client's; the server has its own
    (likes as text, a nested address). Map it at the border, in `dto.ts`.
16. **`[(ngModel)]` into an object in new code.** It mutates the object, and signals do not
    notice. This is Lecture 08's counter bug.
17. **Accepting a `FormGroup` from an assistant when the project asked for Signal Forms.** It
    works, which is why it is easy to miss. Translate it, and keep the behaviour tests green.
18. **A message table keyed by the wrong error key** (`minLength` instead of `minlength`), in
    reactive forms. No error, no message, nothing to notice.

---

## 9. Vocabulary

| Term | Meaning | Where you saw it |
|---|---|---|
| **Template-driven forms** | forms built from `[(ngModel)]` and HTML attributes; state in directives | section 1, Lecture 08's todo |
| **Reactive forms** | forms built from `FormGroup` / `FormControl` objects in the component | `registration-reactive.ts` |
| **Signal Forms** | forms built with `form()` around a model signal; all state is signals | `registration.ts`, `post-edit.ts` |
| **Model** | the signal that holds the form's data | `model = signal({ ...emptyRegistration })` |
| **`form()`** | builds a field tree around a model, with rules and options | both Signal Forms pages |
| **`FieldTree`** | the tree `form()` returns; `form.name` is the tree of one field | `[formField]="form.name"` |
| **`FieldState`** | a field's state, `form.name()`: `value`, `errors`, `touched`, `dirty`, … | `FieldErrors`' input |
| **`[formField]`** | the `FormField` directive that binds an input to a field | every input |
| **`[formRoot]`** | the `FormRoot` directive: `novalidate`, no page reload, calls `submit()` | `<form [formRoot]="form">` |
| **Schema** | a reusable set of rules, made with `schema(fn)`, attached with `apply` | `registration-schema.ts`, `post-schema.ts` |
| **Path** | `p.name` inside a schema: "the name field", not its value | every rule |
| **Touched** | the user has been in the field and left it | `FieldErrors` |
| **Dirty / pristine** | the user has / has not changed the value | Save button, guard |
| **Pending** | an async rule is still running | "Checking…" |
| **`validate`** | a custom rule; `valueOf` reads another field | the password confirmation |
| **`validateHttp`** | an async rule that asks the server through an `httpResource` | "username taken" |
| **`debounce`** | delays the value on its way to the model; leaving the field releases it | `debounce(p.username, 300)` |
| **`submit()` / `submission`** | runs the action only for a valid form; tracks `submitting` | `registration.ts` |
| **`TreeValidationResult`** | what an action returns: nothing for success, or errors | the `catch` branches |
| **`reset(value?)`** | makes fields untouched and pristine; optionally sets the model | after register, after save |
| **`provideSignalFormsConfig`** | app-wide Signal Forms settings, such as CSS classes | `app.config.ts` |
| **`NG_STATUS_CLASSES`** | the `ng-valid`, `ng-touched`, … classes, from `@angular/forms/signals/compat` | `app.config.ts` |
| **`FormBuilder`** | builds reactive form groups; `.nonNullable` resets to initial values | `registration-reactive.ts` |
| **`Validators`** | reactive forms' built-in validator functions | `registration-reactive.ts` |
| **Group validator** | a reactive-forms rule on a group, to see two controls | `passwordsMatch` |
| **`AsyncValidatorFn`** | a reactive-forms rule that returns an observable | `usernameAvailable` |
| **`markAllAsTouched()`** | reactive forms: touch every control, to show every error | `register()` |
| **`valueChanges`** | reactive forms: an observable of the value | section 7 |
| **DTO** | the server's shape of the data; mapped at the border | `dto.ts` |
| **`PATCH`** | change some fields of an item (`PUT` replaces all of it) | `PostApi.update` |
| **Optimistic update** | show the result first, roll back if the server fails | section 5 |
| **`beforeunload`** | the browser event before the page is left; the dialog's text is the browser's | `PostEdit` |
| **Behaviour test** | a test that uses only what a user sees and does | `registration.behaviour.ts` |

---

## Further reading

- **Angular: Signal Forms overview** — <https://angular.dev/guide/forms/signals/overview>
- **Angular: Signal Forms validation** — <https://angular.dev/guide/forms/signals/validation>
- **Angular: Signal Forms schemas** — <https://angular.dev/guide/forms/signals/schemas>
- **Angular: Signal Forms submission** —
  <https://angular.dev/guide/forms/signals/form-submission>
- **Angular: Field state** — <https://angular.dev/guide/forms/signals/field-state-management>
- **Angular: Form logic (`debounce`, `disabled`, `hidden`)** —
  <https://angular.dev/guide/forms/signals/form-logic>
- **Angular: Migrating to Signal Forms** (includes the status classes) —
  <https://angular.dev/guide/forms/signals/migration>
- **Angular: Reactive forms** — <https://angular.dev/guide/forms/reactive-forms>
- **Angular: Validating form input** (reactive and template-driven) —
  <https://angular.dev/guide/forms/form-validation>
- **MDN: `beforeunload`** — <https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event>
- **MDN: `aria-describedby`** —
  <https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby>

The tasks are in [Exercises11-Tasks.md](../Exercises/Exercises11-Tasks.md): exercise 1 (a
Signal Form), 1.6 (translating the reactive version) and 2 (an edit form) are about this class.
To see the three APIs side by side with their state live, run the forms lab in
[Demos/](Demos/). To check yourself, try the quiz **"Which form API is this?"** in
[Quiz/index.html](Quiz/index.html). Testing, accessibility and reviewing AI-written code
continue in [Class 22](Class22-QualityAndReview.md).

---

*Internet Programming · UACS · Lecture 11*
