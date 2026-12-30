import { Routes } from '@angular/router';
import { unsavedChangesGuard } from './shared/unsaved-changes';

export const routes: Routes = [
  { path: '', redirectTo: 'register', pathMatch: 'full' },
  {
    path: 'register',
    loadComponent: () => import('./registration/registration').then((m) => m.RegistrationPage),
    title: 'Register (1)',
  },
  {
    path: 'register-reactive',
    loadComponent: () => import('./legacy/registration-reactive').then((m) => m.RegistrationReactivePage),
    title: 'Register, reactive (1.6)',
  },
  { path: 'posts', loadComponent: () => import('./posts/post-list').then((m) => m.PostList), title: 'Posts (2)' },
  {
    path: 'posts/:id/edit',
    loadComponent: () => import('./posts/post-edit').then((m) => m.PostEdit),
    canDeactivate: [unsavedChangesGuard],
    title: 'Edit a post (2)',
  },
  {
    path: 'accessibility',
    loadComponent: () => import('./accessibility/accessibility-page').then((m) => m.AccessibilityPage),
    title: 'Accessibility (4)',
  },
  { path: 'defer', loadComponent: () => import('./defer/defer-page').then((m) => m.DeferPage), title: '@defer (5)' },
  {
    path: 'ai-feature',
    loadComponent: () => import('./ai-feature/post-search').then((m) => m.PostSearch),
    title: 'An AI feature, for review (6)',
  },
  { path: '**', redirectTo: 'register' },
];
