import { Component, signal } from '@angular/core';
import { RegisterReactive } from './register-reactive/register-reactive';

@Component({
  imports: [RegisterReactive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('forms-demo');
}
