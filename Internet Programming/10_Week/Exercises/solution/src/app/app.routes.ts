import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'users', pathMatch: 'full' },
  { path: 'users', loadComponent: () => import('./users/users-page').then((m) => m.UsersPage), title: 'Users (4)' },
  { path: 'posts', loadComponent: () => import('./posts/posts-page').then((m) => m.PostsPage), title: 'Posts (5)' },
  { path: 'search', loadComponent: () => import('./jokes/search-rx').then((m) => m.SearchRx), title: 'Search, RxJS (6)' },
  {
    path: 'search-signals',
    loadComponent: () => import('./jokes/search-signals').then((m) => m.SearchSignals),
    title: 'Search, signals (6)',
  },
  { path: '**', redirectTo: 'users' },
];
