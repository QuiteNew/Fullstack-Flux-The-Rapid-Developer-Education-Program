import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { JOKES_API } from './joke-api';
import { searchPipeline } from './search-pipeline';
import { SearchRx } from './search-rx';
import { SearchSignals } from './search-signals';

describe('exercise 6 — the search pipeline, in marble diagrams', () => {
  // Each character is one virtual millisecond. Values: L = loading, R = results, E = error.
  const scheduler = () => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  const options = { wait: 10, minLength: 3 };

  it('waits for a pause, then searches once', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const typed = hot('a-b-c', { a: 'c', b: 'co', c: 'com' });
      const search = () => cold('---r|', { r: ['joke'] });
      expectObservable(searchPipeline(typed, search, options)).toBe('14ms L--R', {
        L: { status: 'loading' },
        R: { status: 'loaded', value: ['joke'] },
      });
    });
  });

  it('skips a query that only differs by spaces, and does not search short ones', () => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const typed = hot('a 20ms b 20ms c', { a: 'ab', b: 'abc', c: 'abc ' });
      const search = () => cold('r|', { r: ['joke'] });
      expectObservable(searchPipeline(typed, search, options)).toBe('10ms S 20ms (LR)', {
        S: { status: 'too-short' },
        L: { status: 'loading' },
        R: { status: 'loaded', value: ['joke'] },
      });
    });
  });

  it('a new query cancels the running search (switchMap)', () => {
    scheduler().run(({ hot, cold, expectObservable, expectSubscriptions }) => {
      const typed = hot('a 15ms b', { a: 'cat', b: 'dog' });
      const slow = cold('20ms r|', { r: ['cat joke'] });
      const fast = cold('--r|', { r: ['dog joke'] });
      const search = (q: string) => (q === 'cat' ? slow : fast);
      expectObservable(searchPipeline(typed, search, options)).toBe('10ms L 15ms L-R', {
        L: { status: 'loading' },
        R: { status: 'loaded', value: ['dog joke'] },
      });
      expectSubscriptions(slow.subscriptions).toBe('10ms ^ 15ms !');   // unsubscribed: cancelled
    });
  });

  it('a failed search shows an error, and the box keeps working', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    scheduler().run(({ hot, cold, expectObservable }) => {
      const typed = hot('a 20ms b', { a: 'bad', b: 'good' });
      const search = (q: string): Observable<string[]> =>
        q === 'bad' ? throwError(() => ({ status: 500 })) : cold('r|', { r: ['joke'] });
      expectObservable(searchPipeline(typed, search, options)).toBe('10ms (LE) 17ms (LR)', {
        L: { status: 'loading' },
        E: { status: 'error', message: 'The server had a problem. Try again later.' },
        R: { status: 'loaded', value: ['joke'] },
      });
    });
    expect(error).toHaveBeenCalled();
  });
});

describe('exercise 6 — the two search pages', () => {
  let http: HttpTestingController;
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const response = {
    total: 2,
    result: [
      { id: '1', value: 'A clean joke', categories: [] },
      { id: '2', value: 'A rude joke', categories: ['explicit'] },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const pages: [string, Type<unknown>][] = [['RxJS', SearchRx], ['signals', SearchSignals]];
  for (const [name, component] of pages) {
    it(`${name}: fast typing sends one request, after the pause, and hides explicit jokes`, async () => {
      const fixture = TestBed.createComponent(component);
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;
      const input = page.querySelector('input')!;

      for (const text of ['c', 'co', 'com', 'comp']) {
        input.value = text;
        input.dispatchEvent(new Event('input'));
        await wait(20);
        await fixture.whenStable();
      }
      http.expectNone(() => true);                  // still typing: nothing sent yet

      await wait(400);
      TestBed.tick();                              // not whenStable: it would wait for the open request
      const request = http.expectOne((r) => r.url === `${JOKES_API}/search`);
      expect(request.request.params.get('query')).toBe('comp');
      request.flush(response);
      await fixture.whenStable();

      expect([...page.querySelectorAll('.jokes li')].map((li) => li.textContent)).toEqual(['A clean joke']);
    });
  }
});
