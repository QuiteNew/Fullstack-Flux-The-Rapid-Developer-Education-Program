// Exercise 3: a small module of pure functions, the kind you would ask an AI assistant to test.
// Two spec files test it: post-stats.ai.spec.ts (what assistants typically write) and
// post-stats.spec.ts (what we want). `npm run mutate` breaks this file in six small ways, one
// at a time, and reports which spec notices.
import { Post } from '../data/models';

export function totalLikes(posts: readonly Post[]): number {
  return posts.reduce((sum, post) => sum + post.likes, 0);
}

/** The average number of likes, rounded to one decimal. 0 for no posts, not NaN. */
export function averageLikes(posts: readonly Post[]): number {
  if (posts.length === 0) return 0;
  return Math.round((totalLikes(posts) / posts.length) * 10) / 10;
}

/** The n most liked posts. On a tie, the newer post comes first. */
export function mostLiked(posts: readonly Post[], n: number): Post[] {
  return [...posts]
    .sort((a, b) => b.likes - a.likes || time(b) - time(a))
    .slice(0, n);
}

/** How many posts were published in each month, as { "2026-09": 4, … }, in UTC. */
export function postsPerMonth(posts: readonly Post[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const post of posts) {
    if (post.publishedAt === null) continue;
    const month = String(post.publishedAt.getUTCMonth() + 1).padStart(2, '0');
    const key = `${post.publishedAt.getUTCFullYear()}-${month}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

const time = (post: Post) => post.publishedAt?.getTime() ?? 0;
