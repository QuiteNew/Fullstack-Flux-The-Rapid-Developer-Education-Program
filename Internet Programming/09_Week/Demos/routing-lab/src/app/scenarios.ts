// =========================================================================================
//   Change this number and save. The page reloads with that scenario's route table.
// =========================================================================================
export const ACTIVE = 9;

import { Routes } from '@angular/router';
import { authGuard } from './session';
import { Admin, Home, Login, MovieDetail, MovieList, MoviesLayout, NewMovie, NotFound, Search } from './pages';

export interface Scenario {
  title: string;
  /** What to ask the class before clicking. */
  question: string;
  /** URLs worth trying, shown as buttons. */
  tryThese: string[];
  /** Is withComponentInputBinding() switched on? */
  inputBinding: boolean;
  routes: Routes;
}

export const scenarios: Record<number, Scenario> = {
  1: {
    title: 'The basics: a few routes and a catch-all',
    question: 'Which page does each URL show? What does /movies/abc show, and /moviez?',
    tryThese: ['/', '/movies', '/movies/1', '/movies/abc', '/moviez', '/movies/1/extra'],
    inputBinding: true,
    routes: [
      { path: '', component: Home, title: 'Home' },
      { path: 'movies', component: MovieList, title: 'Movies' },
      { path: 'movies/:id', component: MovieDetail, title: 'Movie' },
      { path: '**', component: NotFound, title: 'Not found' },
    ],
  },

  2: {
    title: 'Order matters: the catch-all first',
    question: 'Same routes as scenario 1, but ** moved to the top. What happens now?',
    tryThese: ['/', '/movies', '/movies/1'],
    inputBinding: true,
    routes: [
      { path: '**', component: NotFound, title: 'Not found' },
      { path: '', component: Home, title: 'Home' },
      { path: 'movies', component: MovieList, title: 'Movies' },
      { path: 'movies/:id', component: MovieDetail, title: 'Movie' },
    ],
  },

  3: {
    title: 'Order matters: :id before new',
    question: 'Click "Add a movie". Which page appears, and what is the id?',
    tryThese: ['/movies', '/movies/new', '/movies/7'],
    inputBinding: true,
    routes: [
      { path: '', component: Home, title: 'Home' },
      { path: 'movies', component: MovieList, title: 'Movies' },
      { path: 'movies/:id', component: MovieDetail, title: 'Movie' },
      { path: 'movies/new', component: NewMovie, title: 'New movie' }, // never reached
      { path: '**', component: NotFound, title: 'Not found' },
    ],
  },

  4: {
    title: 'A redirect without pathMatch',
    question: 'An empty-path redirect with no pathMatch. Does the app even start?',
    tryThese: ['/', '/movies'],
    inputBinding: true,
    routes: [
      // Every path starts with '', so with the default pathMatch: 'prefix' this would match
      // everything, forever. Angular refuses at startup. Add pathMatch: 'full' and save.
      { path: '', redirectTo: 'movies' },
      { path: 'movies', component: MovieList, title: 'Movies' },
      { path: 'movies/:id', component: MovieDetail, title: 'Movie' },
    ],
  },

  5: {
    title: 'Parameters as inputs, switched off',
    question: 'The route matches and has an id. Why is the input undefined? (Then set inputBinding: true.)',
    tryThese: ['/movies/1', '/movies/42'],
    inputBinding: false,
    routes: [
      { path: '', redirectTo: 'movies', pathMatch: 'full' },
      { path: 'movies', component: MovieList, title: 'Movies' },
      { path: 'movies/:id', component: MovieDetail, title: 'Movie' },
    ],
  },

  6: {
    title: 'Query parameters',
    question: 'Which part of the URL is the route, and which is the query? What type is page?',
    tryThese: ['/search', '/search?q=matrix', '/search?q=matrix&page=3', '/search?page=abc'],
    inputBinding: true,
    routes: [
      { path: '', redirectTo: 'search', pathMatch: 'full' },
      { path: 'search', component: Search, title: 'Search' },
    ],
  },

  7: {
    title: 'Nested routes and a layout',
    question: 'Which parts of the page stay when you move between movies? Where do relative links go?',
    tryThese: ['/movies', '/movies/1', '/movies/2', '/movies/new'],
    inputBinding: true,
    routes: [
      { path: '', redirectTo: 'movies', pathMatch: 'full' },
      {
        path: 'movies',
        component: MoviesLayout,
        children: [
          { path: '', component: MovieList, title: 'Movies' },
          { path: 'new', component: NewMovie, title: 'New movie' },
          { path: ':id', component: MovieDetail, title: 'Movie' },
        ],
      },
      { path: '**', component: NotFound, title: 'Not found' },
    ],
  },

  8: {
    title: 'A guard that redirects',
    question: 'Open /admin while logged out. Where do you end up, and how does it know where to return?',
    tryThese: ['/', '/admin', '/login'],
    inputBinding: true,
    routes: [
      { path: '', component: Home, title: 'Home' },
      { path: 'admin', component: Admin, canActivate: [authGuard], title: 'Admin' },
      { path: 'login', component: Login, title: 'Log in' },
    ],
  },

  9: {
    title: 'Lazy loading',
    question: 'Open DevTools, Network tab, filter by JS. What is downloaded when you first open /stats?',
    tryThese: ['/', '/stats'],
    inputBinding: true,
    routes: [
      { path: '', component: Home, title: 'Home' },
      { path: 'stats', loadComponent: () => import('./stats'), title: 'Stats' },
    ],
  },
};

export const scenario: Scenario = scenarios[ACTIVE] ?? scenarios[1]!;
