import { Component, signal } from '@angular/core';

// Exercise 4, BEFORE: a newsletter box as it is often written (and as assistants often generate
// it). It looks fine with a mouse and good eyes. Run an audit (Lighthouse, or axe: see the spec)
// and count the problems. Then compare with signup-after.
@Component({
  selector: 'uacs-signup-before',
  templateUrl: './signup-before.html',
  styleUrl: './signup.css',
})
export class SignupBefore {
  protected readonly email = signal('');
  protected readonly subscribed = signal(false);
  protected readonly invalid = signal(false);

  protected subscribe(): void {
    const ok = /^\S+@\S+\.\S+$/.test(this.email());
    this.invalid.set(!ok);
    this.subscribed.set(ok);
  }
}
