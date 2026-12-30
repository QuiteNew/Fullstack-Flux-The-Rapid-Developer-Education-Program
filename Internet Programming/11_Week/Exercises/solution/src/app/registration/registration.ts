import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, apply, debounce, form, validateHttp } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { API } from '../data/api';
import { User } from '../data/models';
import { UserApi } from '../data/user-api';
import { FieldErrors } from '../shared/field-errors';
import { emptyRegistration, registrationSchema } from './registration-schema';

// Exercise 1: a registration form with Signal Forms.
//   - the model is a signal; form() builds a tree of fields around it
//   - each input is bound with [formField]; value, validity, touched… are signals
//   - the rules are in registration-schema.ts; one more rule here needs the server
@Component({
  selector: 'uacs-registration',
  imports: [FormRoot, FormField, FieldErrors],
  templateUrl: './registration.html',
})
export class RegistrationPage {
  private readonly api = inject(UserApi);

  protected readonly model = signal({ ...emptyRegistration });
  protected readonly registered = signal<User | null>(null);

  protected readonly form = form(
    this.model,
    (p) => {
      apply(p, registrationSchema);   // the rules from registration-schema.ts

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
    },
    {
      // What <form [formRoot]> does on submit, but only when every rule passes.
      submission: {
        // The default, 'pending', submits while the username check is still running: someone
        // could register a taken name by pressing Enter quickly. 'none' waits for every check.
        ignoreValidators: 'none',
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
    },
  );
}
