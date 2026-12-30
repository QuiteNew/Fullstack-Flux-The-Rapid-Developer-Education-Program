import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';

function passwordRule(pattern: RegExp, key: string): ValidatorFn {
  return (control) => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value.length === 0 || pattern.test(value)) {
      return null;
    }

    return { [key]: true };
  };
}

const passwordsMatch: ValidatorFn = (control) => {
  const password: unknown = control.get('password')?.value;
  const confirmation: unknown = control.get('confirmPassword')?.value;

  if (typeof confirmation !== 'string' || confirmation.length === 0) {
    return null;
  }

  return password === confirmation ? null : { passwordMismatch: true };
};

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-register-reactive',
  styleUrl: '../register-signal/register-signal.css',
  templateUrl: './register-reactive.html',
})
export class RegisterReactive {
  readonly registrationForm = new FormGroup(
    {
      fullName: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(8),
          passwordRule(/[a-z]/, 'lowercase'),
          passwordRule(/[A-Z]/, 'uppercase'),
          passwordRule(/\d/, 'number'),
        ],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordsMatch },
  );

  readonly registrationSuccess = signal(false);

  onSubmit(): void {
    this.registrationForm.markAllAsTouched();
    this.registrationSuccess.set(this.registrationForm.valid);
  }

  onFormInput(): void {
    this.registrationSuccess.set(false);
  }
}
