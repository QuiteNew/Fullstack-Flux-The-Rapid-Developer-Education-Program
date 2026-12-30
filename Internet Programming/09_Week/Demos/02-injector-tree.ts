// Demo 2 — injectors form a tree; the closest provider wins.
// Run: node 02-injector-tree.ts
//
// In an app, the root injector is created from app.config.ts, and every component with
// `providers: [...]` gets a child injector. Here we build the same tree by hand.

import '@angular/compiler';
import { Injector } from '@angular/core';

let created = 0;
class TodoStore {
  readonly number = ++created;            // so we can see which instance we got
}

const provider = { provide: TodoStore, useClass: TodoStore, deps: [] };

const root = Injector.create({ providers: [provider] });
const page = Injector.create({ providers: [], parent: root });
const panelA = Injector.create({ providers: [provider], parent: root });
const panelB = Injector.create({ providers: [provider], parent: root });
const insideA = Injector.create({ providers: [], parent: panelA });

console.log('Nothing is created until someone asks: created so far =', created);

const asks: [string, Injector][] = [
  ['root (app.config.ts)', root],
  ['TodoPage (no providers)', page],
  ['TodoPanel A (providers: [TodoStore])', panelA],
  ['TodoPanel B (providers: [TodoStore])', panelB],
  ['TodoBoard inside panel A', insideA],
  ['root, asked again', root],
];
for (const [label, injector] of asks) {
  console.log(`${label.padEnd(40)} → TodoStore #${injector.get(TodoStore).number}`);
}

console.log('\nTotal TodoStores created:', created);
// root, the page and root-again all get #1: one instance, shared.
// Each panel has its own provider, so its own instance; the board inside panel A uses A's.
