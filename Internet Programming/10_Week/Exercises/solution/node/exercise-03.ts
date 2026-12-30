// Exercise 3 — four kinds of mapping, on the same timed input.   Run: node exercise-03.ts
//
// Three clicks, at 0, 120 and 240 ms. Each click starts a "request": a takes 360 ms, b 90 ms,
// c 180 ms. The only difference between the four runs is the mapping operator.
import { Observable, concatMap, exhaustMap, map, mergeMap, switchMap, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { check, summary } from './check.ts';

interface Click { id: string; at: number; takes: number; }
const clicks: Click[] = [
  { id: 'a', at: 0, takes: 360 },
  { id: 'b', at: 120, takes: 90 },
  { id: 'c', at: 240, takes: 180 },
];

const clicks$ = new Observable<Click>((s) => {
  const ids = clicks.map((c) => setTimeout(() => s.next(c), c.at));
  const end = setTimeout(() => s.complete(), 300);
  return () => {
    ids.forEach(clearTimeout);
    clearTimeout(end);
  };
});
const request = (c: Click) => timer(c.takes).pipe(map(() => c.id));

type Mapper = (project: (c: Click) => Observable<string>) => (source: Observable<Click>) => Observable<string>;

function run(name: string, operator: Mapper): Promise<string[]> {
  return new Promise((resolve) => {
    const results: string[] = [];
    const start = Date.now();
    clicks$.pipe(operator(request)).subscribe({
      next: (id) => results.push(id),
      complete: () => {
        console.log(`      ${name.padEnd(10)} -> ${results.join(', ') || '(nothing)'}   (done after ~${Date.now() - start} ms)`);
        resolve(results);
      },
    });
  });
}

// 3.1 — in real time
check('switchMap: a new click cancels the running request', await run('switchMap', switchMap), ['b', 'c']);
check('mergeMap: all run at once; results in the order they finish', await run('mergeMap', mergeMap), ['b', 'a', 'c']);
check('concatMap: one after another, in click order', await run('concatMap', concatMap), ['a', 'b', 'c']);
check('exhaustMap: clicks while busy are ignored', await run('exhaustMap', exhaustMap), ['a']);

// 3.2 — the same in virtual time, with marble diagrams. Each character is 1 ms; "119ms" skips ahead.
// "a" takes up 1 ms, so after 119 more "b" is at 120, and "c" at 240.
const scheduler = new TestScheduler((actual, expected) => check('    marbles', actual, expected));
scheduler.run(({ cold, hot, expectObservable }) => {
  const input = hot('a 119ms b 119ms c');
  const requests = { a: cold('360ms (A|)'), b: cold('90ms (B|)'), c: cold('180ms (C|)') };
  const pick = (x: string) => requests[x as 'a' | 'b' | 'c'];
  console.log('3.2 marbles:');
  expectObservable(input.pipe(switchMap(pick))).toBe('210ms B 209ms C');
  expectObservable(input.pipe(mergeMap(pick))).toBe('210ms B 149ms A 59ms C');
  expectObservable(input.pipe(concatMap(pick))).toBe('360ms A 89ms B 179ms C');
  expectObservable(input.pipe(exhaustMap(pick))).toBe('360ms A');
});

summary();
