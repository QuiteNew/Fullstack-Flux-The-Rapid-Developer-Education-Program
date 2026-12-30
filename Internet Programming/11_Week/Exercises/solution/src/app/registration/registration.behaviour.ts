// How a registration form must BEHAVE, written once and run against both versions of exercise 1
// (Signal Forms, and the reactive version an AI assistant would write). The tests only use what
// a user can see and do: labels, typing, leaving a field, submitting, messages on the screen.
// That is why the same tests fit two implementations, and why they survive a rewrite.
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { NG_STATUS_CLASSES } from '@angular/forms/signals/compat';
import { API } from '../data/api';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const valid = {
  Name: 'Ana Petrova',
  Username: 'ana_p',
  Email: 'ana@example.com',
  City: 'Ohrid',
  Password: 'secret123',
  'Confirm password': 'secret123',
};

export function registrationBehaviour(name: string, component: Type<unknown>): void {
  describe(`exercise 1 — registration (${name})`, () => {
    let fixture: ComponentFixture<unknown>;
    let page: HTMLElement;
    let http: HttpTestingController;

    const input = (label: string) => {
      const labelElement = [...page.querySelectorAll('label')].find((l) => l.textContent?.trim() === label);
      return page.querySelector<HTMLInputElement>(`#${labelElement!.htmlFor}`)!;
    };

    async function type(label: string, value: string) {
      const field = input(label);
      field.value = value;
      field.dispatchEvent(new Event('input'));
      field.dispatchEvent(new Event('blur'));     // leaving the field marks it as touched
      await settle();
    }

    // Not whenStable(): it would wait for the open username check, which only the test can answer.
    async function settle() {
      TestBed.tick();
      await Promise.resolve();
      fixture.detectChanges();
    }

    async function fillIn(values: Record<string, string>) {
      for (const [label, value] of Object.entries(values)) await type(label, value);
    }

    async function submit() {
      page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    }

    /** The submit action finishes a few promise steps after the response; whenStable does not wait for it. */
    async function afterSubmit() {
      await wait(10);
      await fixture.whenStable();
    }

    /** The username check waits for a pause in typing, then asks the server. Answer it. */
    async function answerUsernameCheck(username: string, existing: unknown[]) {
      await wait(350);
      await settle();
      http.expectOne(`${API}/users?username=${username}`).flush(existing);
      await fixture.whenStable();
    }

    const messages = () => [...page.querySelectorAll('.error')].map((e) => e.textContent?.trim());

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting(), provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })],
      });
      http = TestBed.inject(HttpTestingController);
      fixture = TestBed.createComponent(component);
      page = fixture.nativeElement;
      await fixture.whenStable();
    });

    afterEach(() => http.verify());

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

    it('checks the format of each field', async () => {
      await fillIn({ Username: 'a b', Email: 'not-an-email', Password: 'short' });
      expect(messages()).toEqual([
        'Use 3–15 letters, digits or _.',
        'That does not look like an email address.',
        'Use at least 8 characters.',
        'Use at least one digit.',
      ]);
    });

    it('compares the two passwords (a cross-field rule)', async () => {
      await fillIn({ Password: 'secret123', 'Confirm password': 'secret124' });
      expect(messages()).toContain('The passwords do not match.');
      await type('Confirm password', 'secret123');
      expect(messages()).not.toContain('The passwords do not match.');
    });

    it('asks the server whether the username is taken', async () => {
      await type('Username', 'Bret');
      await answerUsernameCheck('Bret', [{ id: '1', username: 'Bret' }]);
      expect(messages()).toContain('That username is already taken.');
    });

    it('does not submit while the username check is still running', async () => {
      await fillIn(valid);              // the check for ana_p is sent, and not answered yet
      await submit();
      http.expectNone({ method: 'POST', url: `${API}/users` });
      await answerUsernameCheck('ana_p', [{ id: '9', username: 'ana_p' }]);   // …and it is taken
      expect(messages()).toContain('That username is already taken.');
    });

    it('registers a valid user, without sending the password, and clears the form', async () => {
      await fillIn(valid);
      await answerUsernameCheck('ana_p', []);
      await submit();

      const post = http.expectOne({ method: 'POST', url: `${API}/users` });
      expect(post.request.body).toEqual({
        name: 'Ana Petrova', username: 'ana_p', email: 'ana@example.com',
        address: { city: 'Ohrid' }, company: { name: '' },
      });
      post.flush({ id: 'k3Xz', ...post.request.body });
      await afterSubmit();

      expect(page.querySelector('[role=status]')?.textContent).toContain('Welcome, Ana Petrova');
      expect(input('Name').value).toBe('');
      expect(messages()).toEqual([]);
    });

    it('shows a message when the server fails', async () => {
      await fillIn(valid);
      await answerUsernameCheck('ana_p', []);
      await submit();
      http.expectOne({ method: 'POST', url: `${API}/users` }).flush('down', { status: 500, statusText: 'Server Error' });
      await afterSubmit();
      expect(messages()).toContain('Registration failed. Is the server running (npm run api)?');
    });
  });
}
