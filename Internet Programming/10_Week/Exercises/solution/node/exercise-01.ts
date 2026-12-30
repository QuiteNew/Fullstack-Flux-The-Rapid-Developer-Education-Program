// Exercise 1 — Observable basics.   Run: node exercise-01.ts
import { Observable, firstValueFrom, from, interval, map, of, take } from 'rxjs';
import { check, record, summary } from './check.ts';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// 1.1 — creating: of, from, interval
check('of emits its arguments, then completes', await record(of(1, 2, 3)), ['next 1', 'next 2', 'next 3', 'complete']);
check('from turns an array into a stream', await record(from(['a', 'b'])), ['next a', 'next b', 'complete']);
check('interval never completes on its own; take(3) ends it',
  await record(interval(10).pipe(take(3))), ['next 0', 'next 1', 'next 2', 'complete']);

// 1.2 — by hand: a countdown, with a teardown function
const log: string[] = [];
function countdown(start: number, ms: number): Observable<number> {
  return new Observable<number>((subscriber) => {
    log.push('start');                 // runs once per subscribe: observables are lazy
    let n = start;
    const id = setInterval(() => {
      subscriber.next(n);
      if (n === 0) subscriber.complete();
      n--;
    }, ms);
    return () => {                     // teardown: runs on complete, error or unsubscribe
      clearInterval(id);
      log.push('teardown');
    };
  });
}

const cd = countdown(3, 10);
check('nothing happens before subscribe', log, []);
check('a countdown from 3', await record(cd), ['next 3', 'next 2', 'next 1', 'next 0', 'complete']);
check('start and teardown ran once each', log, ['start', 'teardown']);

// 1.3 — unsubscribe early
log.length = 0;
const seen: number[] = [];
const subscription = countdown(10, 50).subscribe((n) => seen.push(n));
await wait(175);
subscription.unsubscribe();
const countAtUnsubscribe = seen.length;
await wait(120);
check('values stop arriving after unsubscribe', seen.length, countAtUnsubscribe);
check('...because the teardown cleared the timer', log, ['start', 'teardown']);
check('the first values were 10, 9, 8', seen.slice(0, 3), [10, 9, 8]);

// 1.4 — promise versus observable: eager versus lazy, one run versus one per subscriber
const order: string[] = [];
const promise = new Promise<number>((resolve) => {
  order.push('promise body');
  resolve(1);
});
const observable = new Observable<number>((s) => {
  order.push('observable body');
  s.next(1);
  s.next(2);
  s.complete();
});
order.push('both created');
await promise;
await promise;
order.push('promise awaited twice');
observable.subscribe();
observable.subscribe();
check('the promise ran once, at once; the observable once per subscriber', order,
  ['promise body', 'both created', 'promise awaited twice', 'observable body', 'observable body']);

// 1.5 — back to a promise when one value is all you need
check('firstValueFrom takes the first value, then unsubscribes',
  await firstValueFrom(interval(5).pipe(map((n) => n * 10))), 0);

summary();
