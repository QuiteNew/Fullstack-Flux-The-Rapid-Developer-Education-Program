import { Component, computed, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  value = signal(0);

  isZero = computed(() => this.value() === 0);
  oddEven = computed(() => (this.value() % 2 === 0 ? 'even' : 'odd'));

  increment() {
    this.value.update(v => v + 1);
  }

  decrement() {
    this.value.update(v => v - 1);
  }

  reset() {
    this.value.set(0);
  }
}
