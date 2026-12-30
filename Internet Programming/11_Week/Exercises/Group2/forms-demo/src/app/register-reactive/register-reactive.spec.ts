import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterReactive } from './register-reactive';

describe('RegisterReactive', () => {
  let component: RegisterReactive;
  let fixture: ComponentFixture<RegisterReactive>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterReactive],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterReactive);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires all fields and validates email and password rules', () => {
    expect(component.registrationForm.invalid).toBe(true);

    component.registrationForm.setValue({
      fullName: 'Ada Lovelace',
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'short',
    });

    expect(component.registrationForm.controls.email.hasError('email')).toBe(true);
    expect(component.registrationForm.controls.password.hasError('minlength')).toBe(true);
    expect(component.registrationForm.controls.password.hasError('uppercase')).toBe(true);
    expect(component.registrationForm.controls.password.hasError('number')).toBe(true);
  });

  it('rejects a confirmation that does not match the password', () => {
    component.registrationForm.setValue({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Securepass1',
      confirmPassword: 'Different1',
    });

    expect(component.registrationForm.hasError('passwordMismatch')).toBe(true);

    component.registrationForm.controls.confirmPassword.setValue('Securepass1');

    expect(component.registrationForm.hasError('passwordMismatch')).toBe(false);
  });

  it('shows success only when submitting valid details', () => {
    component.onSubmit();
    expect(component.registrationSuccess()).toBe(false);

    component.registrationForm.setValue({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Securepass1',
      confirmPassword: 'Securepass1',
    });
    component.onSubmit();

    expect(component.registrationSuccess()).toBe(true);
  });
});
