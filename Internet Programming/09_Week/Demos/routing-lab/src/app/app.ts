// The lab's frame: the active route table on the left, the routed page on the right, and under
// it what the router matched and the events it fired. None of this is code students need to
// write; it is here so the class can *see* what the router decided.
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, Event, NavigationCancel, NavigationEnd, NavigationError, NavigationStart,
  RouteConfigLoadEnd, RouteConfigLoadStart, Router, RouterOutlet, Routes } from '@angular/router';
import { ACTIVE, scenario } from './scenarios';
import { Session } from './session';

interface Matched {
  url: string;
  paths: string;
  params: string;
  query: string;
}

function describe(routes: Routes, indent = ''): string[] {
  return routes.flatMap((r) => {
    const parts = [`path: '${r.path ?? ''}'`];
    if (r.component) parts.push(`component: ${r.component.name.replace(/^_/, "")}`);
    if (r.loadComponent) parts.push('loadComponent: () => import(...)');
    if (r.redirectTo !== undefined) parts.push(`redirectTo: '${String(r.redirectTo)}'`);
    if (r.pathMatch) parts.push(`pathMatch: '${r.pathMatch}'`);
    if (r.canActivate) parts.push('canActivate: [authGuard]');
    const line = `${indent}{ ${parts.join(', ')}${r.children ? ', children: [' : ' },'}`;
    return r.children ? [line, ...describe(r.children, indent + '    '), `${indent}] },`] : [line];
  });
}

function describeEvent(e: Event): string | null {
  if (e instanceof NavigationStart) return `NavigationStart   ${e.url}`;
  if (e instanceof NavigationEnd) return `NavigationEnd     ${e.urlAfterRedirects}`;
  if (e instanceof NavigationCancel) return `NavigationCancel  ${e.url} (${e.reason || 'cancelled'})`;
  if (e instanceof NavigationError) return `NavigationError   ${e.url}: ${String(e.error)}`;
  if (e instanceof RouteConfigLoadStart) return `RouteConfigLoadStart (downloading a lazy chunk)`;
  if (e instanceof RouteConfigLoadEnd) return `RouteConfigLoadEnd`;
  return null;
}

@Component({
  imports: [RouterOutlet],
  selector: 'uacs-root',
  template: `
    <header>
      <h1>Routing lab — scenario {{ active }}: {{ scenario.title }}</h1>
      <p class="question">{{ scenario.question }}</p>
    </header>

    <main>
      <aside>
        <h2>Route table</h2>
        <pre class="table">{{ table }}</pre>
        <p>withComponentInputBinding(): <strong>{{ scenario.inputBinding ? 'on' : 'off' }}</strong></p>

        <h2>Try these</h2>
        <div class="urls">
          @for (url of scenario.tryThese; track url) {
            <button type="button" (click)="go(url)">{{ url }}</button>
          }
        </div>
        <form (submit)="$event.preventDefault(); go(typed.value)">
          <label>Any URL <input #typed placeholder="/movies/3?x=1" /></label>
          <button type="submit">Go</button>
        </form>

        @if (hasGuard) {
          <p>Logged in: <strong>{{ session.loggedIn() }}</strong>
            <button type="button" (click)="session.loggedIn.set(!session.loggedIn())">toggle</button></p>
        }
      </aside>

      <section class="page">
        <router-outlet />
      </section>
    </main>

    <footer>
      <div>
        <h2>What matched</h2>
        @if (matched(); as m) {
          <dl>
            <dt>URL</dt><dd>{{ m.url }}</dd>
            <dt>Route paths</dt><dd>{{ m.paths }}</dd>
            <dt>Path params</dt><dd>{{ m.params }}</dd>
            <dt>Query params</dt><dd>{{ m.query }}</dd>
          </dl>
        }
      </div>
      <div>
        <h2>Router events</h2>
        <pre class="log">{{ log().join('\\n') }}</pre>
      </div>
    </footer>
  `,
  styles: `
    :host { display: grid; gap: 1rem; padding: 1rem; font-family: system-ui, sans-serif; color: #1d1d1f; }
    h1 { font-size: 1.4rem; margin: 0; }
    h2 { font-size: 1rem; margin: 0.8rem 0 0.4rem; }
    .question { font-size: 1.15rem; background: #fff3c4; padding: 0.5rem 0.75rem; margin: 0.5rem 0 0; }
    main { display: grid; grid-template-columns: minmax(22rem, 1fr) 1.2fr; gap: 1rem; }
    footer { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    pre { background: #f4f4f6; padding: 0.6rem; overflow-x: auto; font-size: 0.85rem; margin: 0; }
    .urls { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.6rem; }
    button { font: inherit; font-family: ui-monospace, monospace; cursor: pointer; }
    .page { border: 3px solid #3a6ea5; padding: 0 1rem 1rem; min-height: 12rem; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 0.2rem 0.8rem; margin: 0; }
    dt { font-weight: 600; }
    dd { margin: 0; font-family: ui-monospace, monospace; }
  `,
})
export class App {
  protected readonly active = ACTIVE;
  protected readonly scenario = scenario;
  protected readonly table = describe(scenario.routes).join('\n');
  protected readonly hasGuard = scenario.routes.some((r) => r.canActivate);
  protected readonly session = inject(Session);
  protected readonly matched = signal<Matched | null>(null);
  protected readonly log = signal<string[]>([]);
  private readonly router = inject(Router);

  constructor() {
    const subscription = this.router.events.subscribe((e) => {
      const line = describeEvent(e);
      if (line) this.log.update((lines) => [...lines, line].slice(-8));
      if (e instanceof NavigationEnd) this.matched.set(this.readMatch(e.urlAfterRedirects));
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }

  protected go(url: string): void {
    void this.router.navigateByUrl(url.trim() || '/');
  }

  private readMatch(url: string): Matched {
    const chain: ActivatedRouteSnapshot[] = [];
    for (let s: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root; s; s = s.firstChild) {
      if (s.routeConfig) chain.push(s);
    }
    const deepest = chain.at(-1);
    return {
      url,
      paths: chain.map((s) => `'${s.routeConfig?.path}'`).join(' > ') || '(none)',
      params: JSON.stringify(deepest?.params ?? {}),
      query: JSON.stringify(deepest?.queryParams ?? {}),
    };
  }
}
