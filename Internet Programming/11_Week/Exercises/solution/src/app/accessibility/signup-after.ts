import { NgOptimizedImage } from '@angular/common';
import { Component, signal } from '@angular/core';

// Exercise 4, AFTER: the same box, fixed. Every change is listed in signup-after.html.
@Component({
  selector: 'uacs-signup-after',
  imports: [NgOptimizedImage],
  templateUrl: './signup-after.html',
  styleUrl: './signup.css',
})
export class SignupAfter {
  protected readonly email = signal('');
  protected readonly subscribed = signal(false);
  protected readonly invalid = signal(false);

  protected subscribe(): void {
    const ok = /^\S+@\S+\.\S+$/.test(this.email());
    this.invalid.set(!ok);
    this.subscribed.set(ok);
  }
}
