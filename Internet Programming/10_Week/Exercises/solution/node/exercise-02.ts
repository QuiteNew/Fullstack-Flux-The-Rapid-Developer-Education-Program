// Exercise 2 — the Lecture 06 report, as an observable pipeline.   Run: node exercise-02.ts
// The report: living authors with at least two books, newest first, as "name: 2 Novels, 1 Collection".
import { Observable, concatMap, delay, filter, from, map, of, scan, take, toArray } from 'rxjs';
import { check, summary } from './check.ts';

interface Book { title: string; year: number; type: string; }
interface Author { name: string; alive: boolean; books: Book[]; }

const authors: Author[] = [
  { name: 'Kazuo Ishiguro', alive: true, books: [
    { title: 'The Remains of the Day', year: 1989, type: 'Novel' },
    { title: 'Nocturnes', year: 2009, type: 'Collection' },
    { title: 'Klara and the Sun', year: 2021, type: 'Novel' },
  ] },
  { name: 'Ursula K. Le Guin', alive: false, books: [
    { title: 'The Dispossessed', year: 1974, type: 'Novel' },
    { title: 'The Word for World Is Forest', year: 1972, type: 'Novella' },
  ] },
  { name: 'Ted Chiang', alive: true, books: [
    { title: 'Stories of Your Life and Others', year: 2002, type: 'Collection' },
    { title: 'Exhalation', year: 2019, type: 'Collection' },
  ] },
  { name: 'Sally Rooney', alive: true, books: [{ title: 'Normal People', year: 2018, type: 'Novel' }] },
];

// The same small pure functions as Lecture 06. They do not care whether the data is an array or a stream.
const isAlive = (a: Author) => a.alive;
const hasAtLeast = (n: number) => (a: Author) => a.books.length >= n;
const latestYear = (a: Author) => Math.max(...a.books.map((b) => b.year));
const newestFirst = (a: Author, b: Author) => latestYear(b) - latestYear(a);
const countBy = (books: Book[]) =>
  books.reduce<Record<string, number>>((c, b) => ({ ...c, [b.type]: (c[b.type] ?? 0) + 1 }), {});
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const line = (a: Author) =>
  `${a.name}: ${Object.entries(countBy(a.books)).map(([t, c]) => plural(c, t)).join(', ')}`;

const expected = ['Kazuo Ishiguro: 2 Novels, 1 Collection', 'Ted Chiang: 2 Collections'];

// 2.1 — filter works item by item; sorting needs ALL the items, so toArray first.
const report = (source: Observable<Author>) =>
  source.pipe(
    filter(isAlive),
    filter(hasAtLeast(2)),
    toArray(),                         // waits for complete, then emits one array
    map((list) => list.toSorted(newestFirst).map(line)),
  );

const firstReport = await new Promise<string[]>((resolve) => report(from(authors)).subscribe(resolve));
check('2.1 the report, from an array', firstReport, expected);

// 2.2 — the authors arrive one by one, 30 ms apart (as if from a paged API). Same pipeline.
const arriving = from(authors).pipe(concatMap((a) => of(a).pipe(delay(30))));
const finalReport = await new Promise<string[]>((resolve) => report(arriving).subscribe(resolve));
check('2.2 the same pipeline on a stream over time', finalReport, expected);

// 2.3 — a report that updates as each author arrives: scan is reduce over time.
const snapshots: string[][] = [];
await new Promise<void>((resolve) =>
  arriving
    .pipe(
      filter(isAlive),
      filter(hasAtLeast(2)),
      scan((chosen: Author[], a: Author) => [...chosen, a], []),
      map((chosen) => chosen.toSorted(newestFirst).map(line)),
    )
    .subscribe({ next: (lines) => snapshots.push(lines), complete: resolve }),
);
check('2.3 scan: one updated report per qualifying author', snapshots,
  [['Kazuo Ishiguro: 2 Novels, 1 Collection'], expected]);

// 2.4 — a stream that never completes: toArray waits forever. take(n) is one way out.
const endless = new Observable<Author>((s) => {
  authors.forEach((a) => s.next(a));  // ...and never s.complete()
});
let toArrayEmitted = false;
report(endless).subscribe(() => (toArrayEmitted = true)).unsubscribe();
check('2.4 toArray on an endless stream emits nothing', toArrayEmitted, false);
const withTake = await new Promise<string[]>((resolve) => report(endless.pipe(take(4))).subscribe(resolve));
check('2.4 ...but after take(4) it completes, and the report appears', withTake, expected);

summary();
