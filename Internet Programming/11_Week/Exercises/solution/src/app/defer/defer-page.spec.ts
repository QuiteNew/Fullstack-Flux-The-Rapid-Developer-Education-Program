import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { API } from '../data/api';
import { DeferPage } from './defer-page';

describe('exercise 5 — @defer', () => {
  it('shows the placeholder first, and the chart once the block is triggered', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
      // Manual: the test decides when the block moves on, instead of waiting for a viewport.
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DeferPage);
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne(`${API}/posts`).flush([
      { id: '1', userId: 1, title: 'Popular', body: '', likes: '100' },
      { id: '2', userId: 1, title: 'Less so', body: '', likes: '12' },
    ]);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.textContent).toContain('The chart appears when you scroll here.');
    expect(page.querySelector('uacs-likes-chart')).toBeNull();

    const [block] = await fixture.getDeferBlocks();
    await block!.render(DeferBlockState.Loading);
    expect(page.textContent).toContain('Loading the chart…');

    await block!.render(DeferBlockState.Complete);
    expect(page.querySelector('figcaption')?.textContent).toContain('The 2 most liked posts');
    expect([...page.querySelectorAll('svg rect')].map((r) => r.getAttribute('width'))).toEqual(['300', '36']);
  });
});
