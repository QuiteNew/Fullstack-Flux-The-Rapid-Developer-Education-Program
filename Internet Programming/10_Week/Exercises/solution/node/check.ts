// A tiny checker, as in Lecture 05: compare, print, count.
import { isDeepStrictEqual } from 'node:util';

let failures = 0;

export function check(name: string, actual: unknown, expected: unknown): void {
  const ok = isDeepStrictEqual(actual, expected);
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) console.log('      expected', JSON.stringify(expected), '\n      got     ', JSON.stringify(actual));
}

export function summary(): void {
  console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
  process.exitCode = failures === 0 ? 0 : 1;
}

/** Collects every notification of an observable until it completes or errors. */
export function record(source: { subscribe(observer: object): unknown }): Promise<string[]> {
  return new Promise((resolve) => {
    const log: string[] = [];
    source.subscribe({
      next: (v: unknown) => log.push(`next ${String(v)}`),
      error: (e: Error) => {
        log.push(`error ${e.message}`);
        resolve(log);
      },
      complete: () => {
        log.push('complete');
        resolve(log);
      },
    });
  });
}
