import { Component, signal } from '@angular/core';

@Component({
  imports: [],
  selector: 'uacs-hello',
  styleUrl: './hello.css',
  templateUrl: './hello.html',
})
export class Hello {
  names = ["Wekoslav", "Weko"];
  index = signal(0);
  name = signal(this.names[this.index()]);

  changeName() {
    this.index.update(old => 1 - old);
    this.name.set(this.names[this.index()]);
  }
}
