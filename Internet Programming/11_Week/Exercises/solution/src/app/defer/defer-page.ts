import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { API } from '../data/api';
import { parsePosts } from '../data/dto';
import { LikesChart } from './likes-chart';

// Exercise 5: the chart is far down the page. @defer (on viewport) splits LikesChart into its own
// JavaScript chunk, downloaded only when its placeholder scrolls into view. Run `ng build` and
// look for it under "Lazy chunk files"; open DevTools → Network and scroll.
@Component({
  selector: 'uacs-defer-page',
  imports: [LikesChart],
  templateUrl: './defer-page.html',
})
export class DeferPage {
  protected readonly posts = httpResource(() => `${API}/posts`, { parse: parsePosts, defaultValue: [] });
}
