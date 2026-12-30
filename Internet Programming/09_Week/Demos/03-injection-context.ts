// Demo 3 — where inject() works, and where it does not.
// Run: node 03-injection-context.ts

import '@angular/compiler';
import { Injector, inject, runInInjectionContext } from '@angular/core';

class Clock {
  now(): string {
    return new Date().toLocaleTimeString('en-GB');
  }
}

class Greeter {
  // 1. A field initializer: runs while the injector is creating the Greeter → works.
  private readonly clock = inject(Clock);

  greet(): string {
    return `Good day! It is ${this.clock.now()}.`;
  }

  // 2. A method, called later by ordinary code → there is no injector around any more.
  greetLater(): string {
    const clock = inject(Clock);
    return `It is still ${clock.now()}.`;
  }
}

const injector = Injector.create({
  providers: [
    { provide: Clock, useClass: Clock, deps: [] },
    { provide: Greeter, useClass: Greeter, deps: [] },
  ],
});

const greeter = injector.get(Greeter);
console.log('field initializer:', greeter.greet());

try {
  console.log(greeter.greetLater());
} catch (error) {
  console.log('in a method:', (error as Error).message.split('. Find more')[0]);
}

// 3. You can lend an injector to a piece of code. The router does exactly this when it calls
//    a guard — which is why `inject(Session)` works inside canActivate.
console.log('runInInjectionContext:', runInInjectionContext(injector, () => greeter.greetLater()));

// 4. And nobody provided it at all:
class Weather {}
try {
  injector.get(Weather);
} catch (error) {
  console.log('missing provider:', (error as Error).message.split('. Find more')[0]);
}
