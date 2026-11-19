// Exercise 2 — your first component.
// Generated with: ng generate component about-me --inline-template --inline-style
import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-about-me',
  imports: [DatePipe],
  template: `
    <h2>Hello, I'm {{ name() }}</h2>
    <p>Today is {{ today | date: 'fullDate' }}.</p>
  `,
})
export class AboutMe {
  readonly name = input('Ana');
  protected readonly today = new Date();
}
