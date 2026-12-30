// Exercise 4: an accessibility check that runs with the other tests. axe-core is the engine
// behind many audit tools (Lighthouse's accessibility score uses it too).
// jsdom does not lay pages out or paint them, so axe cannot measure COLOUR CONTRAST here; it
// reports that rule as "incomplete". Check contrast in the browser (Lighthouse, or DevTools).
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { SignupAfter } from './signup-after';
import { SignupBefore } from './signup-before';

async function audit(component: Type<unknown>) {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  const result = await axe.run(fixture.nativeElement as HTMLElement, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] },
  });
  return {
    violations: result.violations.map((v) => v.id).sort(),
    incomplete: result.incomplete.map((v) => v.id),
  };
}

describe('exercise 4 — accessibility', () => {
  it('finds SOME of the problems in the "before" box', async () => {
    const { violations } = await audit(SignupBefore);
    expect(violations).toEqual(['button-name', 'image-alt']);
    // …and that is all, here. Run in a real browser on the /accessibility page, axe also finds
    // color-contrast (2.07:1, needs 4.5:1) and heading-order (h1, h2, then h5): 4 in total.
    // signup-after.html lists ten changes. An automated audit does not see that:
    //   - the <div (click)> is meant to be a button (it cannot be reached with the keyboard);
    //   - the placeholder is the only label (axe accepts it as a name; it vanishes as you type);
    //   - the error is only a red border, and the success only a ✓;
    //   - "here" does not say where the link goes;
    // Tools catch the mechanical problems. The rest needs a person with a keyboard.
  });

  it('finds nothing in the "after" box', async () => {
    const { violations } = await audit(SignupAfter);
    expect(violations).toEqual([]);
  });

  it('cannot judge colour contrast without a browser', async () => {
    const { incomplete } = await audit(SignupBefore);
    expect(incomplete).toContain('color-contrast');
  });
});
