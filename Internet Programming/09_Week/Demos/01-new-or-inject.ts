// Demo 1 — "Do not create what you depend on — ask for it."
// Run: node 01-new-or-inject.ts
//
// The same report, written twice. The first creates its own data source with `new`; the second
// asks for one. Then try to test both without touching the network.

import '@angular/compiler';
import { Injector, inject } from '@angular/core';

interface Movie { title: string; rating: number; }

// The real thing: it would call a server. (Here it only pretends, and complains loudly.)
class MovieApi {
  load(): Movie[] {
    throw new Error('MovieApi.load(): no network in the classroom!');
  }
}

// ---- 1. Creates its own dependency ----
class HardWiredReport {
  private readonly api = new MovieApi();          // decided here, forever
  best(): string {
    const movies = this.api.load();
    return movies.toSorted((a, b) => b.rating - a.rating)[0]?.title ?? 'none';
  }
}

// ---- 2. Asks for it ----
class Report {
  private readonly api = inject(MovieApi);        // whoever creates Report decides which one
  best(): string {
    const movies = this.api.load();
    return movies.toSorted((a, b) => b.rating - a.rating)[0]?.title ?? 'none';
  }
}

// A fake with the same shape — what Lecture 05's checks did with a fake fetch.
class FakeMovieApi {
  load(): Movie[] {
    return [{ title: 'Honeyland', rating: 8.0 }, { title: 'Parasite', rating: 8.5 }];
  }
}

try {
  console.log('hard-wired:', new HardWiredReport().best());
} catch (error) {
  console.log('hard-wired: cannot be tested without the network —', (error as Error).message);
}

// The injector decides what MovieApi means. For the test, it means the fake.
const testInjector = Injector.create({
  providers: [
    { provide: MovieApi, useClass: FakeMovieApi, deps: [] },
    { provide: Report, useClass: Report, deps: [] },
  ],
});
console.log('injected, with a fake:', testInjector.get(Report).best());

// Report itself did not change at all. That is inversion of control: Report no longer
// controls where its data comes from — the code that assembles the app does.
