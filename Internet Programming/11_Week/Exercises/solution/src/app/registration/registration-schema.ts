import { email, minLength, pattern, required, schema, validate } from '@angular/forms/signals';
import { Registration } from '../data/models';

export const emptyRegistration: Registration = {
  name: '',
  username: '',
  email: '',
  city: '',
  password: '',
  confirmPassword: '',
};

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
