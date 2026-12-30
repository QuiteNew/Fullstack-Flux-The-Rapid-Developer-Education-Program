import { Component, computed, input } from '@angular/core';
import { Post } from '../data/models';
import { mostLiked } from '../stats/post-stats';

/** A bar chart of the most liked posts, in plain SVG. The "heavy" part of exercise 5's page. */
@Component({
  selector: 'uacs-likes-chart',
  templateUrl: './likes-chart.html',
})
export class LikesChart {
  readonly posts = input.required<readonly Post[]>();

  protected readonly bars = computed(() => {
    const top = mostLiked(this.posts(), 10);
    const highest = Math.max(1, ...top.map((p) => p.likes));
    return top.map((post, i) => ({
      post,
      y: i * 28,
      width: Math.round((post.likes / highest) * 300),
    }));
  });
}
