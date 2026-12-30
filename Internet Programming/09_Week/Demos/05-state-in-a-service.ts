// Demo 5 — state in a service: a private signal, a read-only view, immutable methods.
// Run: node 05-state-in-a-service.ts
//
// Two "components" (plain classes here) inject the same store. Neither knows the other exists,
// yet each sees the other's changes — the essence of exercise 1.

import '@angular/compiler';
import { Injector, computed, inject, signal } from '@angular/core';

interface Todo { readonly id: number; readonly text: string; readonly done: boolean; }

class TodoStore {
  readonly #todos = signal<Todo[]>([{ id: 1, text: 'Read the notes', done: false }]);
  readonly todos = this.#todos.asReadonly();
  readonly completed = computed(() => this.#todos().filter((t) => t.done).length);

  add(text: string): void {
    this.#todos.update((list) => [...list, { id: list.length + 1, text, done: false }]);
  }

  toggle(id: number): void {
    this.#todos.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }
}

class TodoInput {                                   // only adds
  private readonly store = inject(TodoStore);
  type(text: string): void { this.store.add(text); }
}

class TodoBoard {                                   // only shows
  private readonly store = inject(TodoStore);
  render(): string {
    const lines = this.store.todos().map((t) => `  [${t.done ? 'x' : ' '}] ${t.id}. ${t.text}`);
    return `${lines.join('\n')}\n  ${this.store.completed()} of ${this.store.todos().length} done`;
  }
}

const app = Injector.create({
  providers: [TodoStore, TodoInput, TodoBoard].map((c) => ({ provide: c, useClass: c, deps: [] })),
});
const input = app.get(TodoInput);
const board = app.get(TodoBoard);
const store = app.get(TodoStore);

console.log('start:\n' + board.render());
input.type('Write a service');
store.toggle(1);
console.log('after the input added one and the first was ticked:\n' + board.render());

// The read-only view really is read-only:
console.log('\ncan the board call set()?', 'set' in store.todos ? 'yes' : 'no — there is no set on a read-only signal');

// And the bug from last week's class, for comparison: change the object in place, then
// set the same array back. The signal sees the same reference — no change, stale counter.
const naive = signal<Todo[]>([{ id: 1, text: 'Mutate me', done: false }]);
const naiveDone = computed(() => naive().filter((t) => t.done).length);
console.log('\nin-place: done before =', naiveDone());
(naive()[0] as { done: boolean }).done = true;     // what [(ngModel)]="todo.completed" does
naive.set(naive());
console.log('in-place: the todo says done =', naive()[0]?.done, '— the counter says', naiveDone());
