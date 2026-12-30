import { Component } from '@angular/core';
import { SignupAfter } from './signup-after';
import { SignupBefore } from './signup-before';

@Component({
  selector: 'uacs-accessibility-page',
  imports: [SignupBefore, SignupAfter],
  templateUrl: './accessibility-page.html',
})
export class AccessibilityPage {}
