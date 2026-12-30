// The pages are deliberately tiny: the lab is about which one the router picks, not what is on it.
import { Component, inject, input, numberAttribute } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Session } from './session';

@Component({
  selector: 'uacs-home',
  template: `<h2>Home</h2><p>The empty path. Try the links on the left.</p>`,
})
export class Home {}

@Component({
  selector: 'uacs-movie-list',
  imports: [RouterLink],
  template: `
    <h2>Movie list</h2>
    <ul>
      <li><a routerLink="1">Movie 1</a> (relative link)</li>
      <li><a routerLink="2">Movie 2</a></li>
      <li><a routerLink="new">Add a movie</a></li>
    </ul>
  `,
})
export class MovieList {}

@Component({
  selector: 'uacs-movie-detail',
  imports: [RouterLink],
  template: `
    <h2>Movie detail</h2>
    <p>The <code>id</code> input is: <strong>{{ id() ?? 'undefined' }}</strong></p>
    <p class="aside">
      What the route itself says (<code>ActivatedRoute</code>): id = {{ route.snapshot.paramMap.get('id') }}
    </p>
    <a routerLink="..">Back to the list</a>
  `,
})
export class MovieDetail {
  readonly id = input<string>();
  protected readonly route = inject(ActivatedRoute);
}

@Component({
  selector: 'uacs-new-movie',
  template: `<h2>New movie</h2><p>The form for adding a movie would be here.</p>`,
})
export class NewMovie {}

@Component({
  selector: 'uacs-not-found',
  template: `<h2>404 — not found</h2><p>Nothing in the route table matched.</p>`,
})
export class NotFound {}

@Component({
  selector: 'uacs-search',
  template: `
    <h2>Search</h2>
    <p>q = <strong>{{ q() ?? 'undefined' }}</strong>, page = <strong>{{ page() }}</strong>
      ({{ typeOfPage() }})</p>
    <button type="button" (click)="next()">Next page</button>
  `,
})
export class Search {
  readonly q = input<string>();
  readonly page = input(1, { transform: numberAttribute });
  private readonly router = inject(Router);

  protected typeOfPage(): string {
    return typeof this.page();
  }

  protected next(): void {
    void this.router.navigate([], { queryParams: { page: this.page() + 1 }, queryParamsHandling: 'merge' });
  }
}

@Component({
  selector: 'uacs-movies-layout',
  imports: [RouterOutlet, RouterLink],
  template: `
    <section class="layout">
      <h2>Movies section (the layout — stays on screen)</h2>
      <nav><a routerLink=".">All</a> · <a routerLink="1">1</a> · <a routerLink="2">2</a></nav>
      <div class="inner"><router-outlet /></div>
    </section>
  `,
})
export class MoviesLayout {}

@Component({
  selector: 'uacs-admin',
  template: `<h2>Admin</h2><p>Only for people who are logged in.</p>`,
})
export class Admin {}

@Component({
  selector: 'uacs-login',
  template: `
    <h2>Log in</h2>
    <p>returnUrl = <strong>{{ returnUrl() ?? 'undefined' }}</strong></p>
    <button type="button" (click)="logIn()">Log in (pretend)</button>
  `,
})
export class Login {
  readonly returnUrl = input<string>();
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected logIn(): void {
    this.session.loggedIn.set(true);
    void this.router.navigateByUrl(this.returnUrl() ?? '/');
  }
}
