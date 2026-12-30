import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submit } from '@angular/forms/signals';
import { RegisterSignal } from './register-signal';

describe('RegisterSignal', () => {
  let component: RegisterSignal;
  let fixture: ComponentFixture<RegisterSignal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterSignal],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterSignal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires every registration field', () => {
    expect(component.registrationForm().invalid()).toBe(true);
    expect(component.registrationForm.fullName().invalid()).toBe(true);
    expect(component.registrationForm.email().invalid()).toBe(true);
    expect(component.registrationForm.password().invalid()).toBe(true);
    expect(component.registrationForm.confirmPassword().invalid()).toBe(true);
  });

  it('validates email format and the password rules', () => {
    component.registrationModel.set({
      fullName: 'Ada Lovelace',
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'short',
    });

    expect(component.registrationForm.email().invalid()).toBe(true);
    expect(component.registrationForm.password().invalid()).toBe(true);
  });

  it('rejects a confirmation that does not match the password', () => {
    component.registrationModel.set({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Securepass1',
      confirmPassword: 'Different1',
    });

    expect(component.registrationForm.confirmPassword().invalid()).toBe(true);

    component.registrationModel.update((registration) => ({
      ...registration,
      confirmPassword: 'Securepass1',
    }));

    expect(component.registrationForm.confirmPassword().valid()).toBe(true);
  });

  it('runs the configured submission action for valid details', async () => {
    component.registrationModel.set({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Securepass1',
      confirmPassword: 'Securepass1',
    });

    await submit(component.registrationForm);

    expect(component.registrationSuccess()).toBe(true);
  });
});
