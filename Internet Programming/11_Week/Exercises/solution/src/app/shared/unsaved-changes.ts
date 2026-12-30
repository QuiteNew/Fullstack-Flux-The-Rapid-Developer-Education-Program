// Lecture 09's guard (exercise 5 there), copied unchanged: it works for any component that can
// tell whether it has unsaved changes. With Signal Forms, that is computed(() => form().dirty()).
import { CanDeactivateFn } from '@angular/router';
import { Signal } from '@angular/core';

export interface HasUnsavedChanges {
  readonly dirty: Signal<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component.dirty() || confirm('You have unsaved changes. Leave this page anyway?');
