import { Component, input } from '@angular/core';
import { FieldState } from '@angular/forms/signals';

// Shows a field's errors, but only after the user has touched it (left it, or tried to submit).
// Errors on an untouched field would shout at people before they had a chance to type.
@Component({
  selector: 'uacs-field-errors',
  templateUrl: './field-errors.html',
})
export class FieldErrors {
  readonly field = input.required<FieldState<unknown>>();
  /** The id the input points to with aria-describedby, so screen readers announce the errors. */
  readonly id = input.required<string>();
}
