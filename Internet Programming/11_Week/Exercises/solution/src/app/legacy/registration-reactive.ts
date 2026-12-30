import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  AsyncValidatorFn,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Observable, firstValueFrom, map, switchMap, timer } from 'rxjs';
import { API } from '../data/api';
import { User } from '../data/models';
import { UserApi } from '../data/user-api';

// Exercise 1.6: the SAME registration form, as an AI assistant typically writes it today: with
// reactive forms (FormBuilder, FormGroup, Validators). It works, and it passes the same behaviour
// tests as the Signal Forms version (registration.behaviour.ts). Your job in class is to
// translate it to Signal Forms, keeping those tests green. Compare it with
// ../registration/registration.ts and ../registration/registration-schema.ts.

/** A custom rule on one control. (A second Validators.pattern would report the same 'pattern' key twice.) */
const hasDigit: ValidatorFn = (control) =>
  control.value === '' || /\d/.test(control.value) ? null : { digit: true };

/** A rule on the GROUP, because it needs two controls. Reactive forms have no other way to see a sibling. */
const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return confirm !== '' && password !== confirm ? { mismatch: true } : null;
};

/** An async rule: wait for a pause (timer), then ask the server. Reactive forms cancel the previous one. */
function usernameAvailable(http: HttpClient): AsyncValidatorFn {
  return (control): Observable<ValidationErrors | null> =>
    timer(300).pipe(
      switchMap(() => http.get<unknown[]>(`${API}/users`, { params: { username: control.value } })),
      map((matches) => (matches.length > 0 ? { taken: true } : null)),
    );
}

/** Error keys → messages, in the order they should be shown. */
const MESSAGES: Record<string, Record<string, string>> = {
  name: { required: 'Enter your name.' },
  username: { required: 'Choose a username.', pattern: 'Use 3–15 letters, digits or _.', taken: 'That username is already taken.' },
  email: { required: 'Enter your email address.', email: 'That does not look like an email address.' },
  city: { required: 'Enter your city.' },
  password: { required: 'Choose a password.', minlength: 'Use at least 8 characters.', digit: 'Use at least one digit.' },
  confirmPassword: { required: 'Type the password again.' },
};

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
}
