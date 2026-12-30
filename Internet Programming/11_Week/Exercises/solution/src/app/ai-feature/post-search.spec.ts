// The test the assistant wrote along with the feature. It passes, and it would still pass if
// search() did nothing at all. Part of exercise 6: what would a test that matters check?
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PostSearch } from './post-search';

describe('PostSearch', () => {
  it('should create', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const fixture = TestBed.createComponent(PostSearch);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
