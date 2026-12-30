// Checks that each scenario really behaves the way the lab (and the README) says it does.
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { scenarios } from './scenarios';
import { Session } from './session';

async function visit(n: number, url: string): Promise<string> {
  const s = scenarios[n]!;
  TestBed.configureTestingModule({
    providers: [s.inputBinding ? provideRouter(s.routes, withComponentInputBinding()) : provideRouter(s.routes)],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return (harness.routeNativeElement?.textContent ?? '').replace(/\s+/g, ' ');
}

describe('routing lab scenarios', () => {
  it('1: basics and the catch-all', async () => {
    expect(await visit(1, '/movies/abc')).toContain('The id input is: abc');
    TestBed.resetTestingModule();
    expect(await visit(1, '/moviez')).toContain('404');
    TestBed.resetTestingModule();
    expect(await visit(1, '/movies/1/extra')).toContain('404');
  });

  it('2: ** first swallows everything', async () => {
    expect(await visit(2, '/movies')).toContain('404');
    TestBed.resetTestingModule();
    expect(await visit(2, '/')).toContain('404');
  });

  it('3: :id before new makes new an id', async () => {
    expect(await visit(3, '/movies/new')).toContain('The id input is: new');
  });

  it('4: an empty-path redirect without pathMatch is refused', () => {
    TestBed.configureTestingModule({ providers: [provideRouter(scenarios[4]!.routes)] });
    expect(() => TestBed.inject(Router)).toThrowError(/NG04014/);
  });

  it('5: without input binding the input stays undefined, but the route has the id', async () => {
    const text = await visit(5, '/movies/1');
    expect(text).toContain('The id input is: undefined');
    expect(text).toContain('id = 1');
  });

  it('6: query parameters become inputs; page is turned into a number', async () => {
    expect(await visit(6, '/search?q=matrix&page=3')).toContain('q = matrix, page = 3 (number)');
    TestBed.resetTestingModule();
    expect(await visit(6, '/search?page=abc')).toContain('page = NaN (number)');
  });

  it('7: nested routes keep the layout; new wins over :id because it comes first', async () => {
    const text = await visit(7, '/movies/new');
    expect(text).toContain('Movies section');
    expect(text).toContain('New movie');
  });

  it('8: the guard sends a logged-out user to login with a returnUrl', async () => {
    await visit(8, '/admin');
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fadmin');
    TestBed.inject(Session).loggedIn.set(true);
    await TestBed.inject(Router).navigateByUrl('/admin');
    expect(TestBed.inject(Router).url).toBe('/admin');
  });

  it('9: the lazy route loads', async () => {
    expect(await visit(9, '/stats')).toContain('its own chunk');
  });
});
