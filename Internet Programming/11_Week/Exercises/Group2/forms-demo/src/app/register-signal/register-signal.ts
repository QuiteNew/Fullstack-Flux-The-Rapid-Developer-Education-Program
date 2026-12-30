import { Component, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  minLength,
  pattern,
  required,
  submit,
  validate,
} from '@angular/forms/signals';

interface RegistrationData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const lowercaseLetter = /[a-z]/;
const uppercaseLetter = /[A-Z]/;
const digit = /\d/;

@Component({
  imports: [FormField, FormRoot],
  selector: 'app-register-signal',
  styleUrl: './register-signal.css',
  templateUrl: './register-signal.html',
})
export class RegisterSignal {
  readonly registrationModel = signal<RegistrationData>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  readonly registrationForm = form(
    this.registrationModel,
    (path) => {
      required(path.fullName, { message: 'Enter your full name.' });

      required(path.email, { message: 'Enter your email address.' });
      email(path.email, { message: 'Enter a valid email address.' });

      required(path.password, { message: 'Enter a password.' });
      minLength(path.password, 8, {
        message: 'Use at least 8 characters.',
      });
      pattern(path.password, lowercaseLetter, {
        message: 'Include a lowercase letter.',
      });
      pattern(path.password, uppercaseLetter, {
        message: 'Include an uppercase letter.',
      });
      pattern(path.password, digit, { message: 'Include a number.' });

      required(path.confirmPassword, {
        message: 'Confirm your password.',
      });
      validate(path.confirmPassword, ({ value, valueOf }) => {
        const confirmation = value();
        if (!confirmation || confirmation === valueOf(path.password)) {
          return;
        }

        return {
          kind: 'passwordMismatch',
          message: 'Passwords do not match.',
        };
      });
    },
    {
      submission: {
        action: async () => {
          this.registrationSuccess.set(true);
        },
        onInvalid: () => this.registrationSuccess.set(false),
      },
    },
  );

  readonly registrationSuccess = signal(false);

  onFormInput(): void {
    this.registrationSuccess.set(false);
  }
}
