// What an AI assistant typically writes when asked "write tests for post-stats.ts".
// Everything passes, and the file looks thorough. Read it critically:
//   - expected values are computed the same way the code computes them (so they agree with any bug);
//   - only the "happy path": no empty list, no ties, no edge of a month;
//   - several checks only say "something came back" (toBeDefined, length, typeof).
// Run `npm run mutate` to see how many deliberately planted bugs these tests miss.
import { Post } from '../data/models';
import { averageLikes, mostLiked, postsPerMonth, totalLikes } from './post-stats';

const posts: Post[] = [
  { id: '1', userId: '1', title: 'First', body: '', likes: 10, publishedAt: new Date('2026-09-01T10:00:00Z') },
  { id: '2', userId: '1', title: 'Second', body: '', likes: 30, publishedAt: new Date('2026-09-10T10:00:00Z') },
  { id: '3', userId: '2', title: 'Third', body: '', likes: 20, publishedAt: new Date('2026-10-05T10:00:00Z') },
];

describe('post-stats (as an AI wrote the tests)', () => {
  it('should calculate total likes', () => {
    const expected = posts.reduce((sum, p) => sum + p.likes, 0);
    expect(totalLikes(posts)).toBe(expected);
  });

  it('should calculate average likes', () => {
    const result = averageLikes(posts);
    expect(result).toBeDefined();
    expect(typeof result).toBe('number');
  });

  it('should return most liked posts', () => {
    const result = mostLiked(posts, 2);
    expect(result).toBeTruthy();
    expect(result.length).toBeLessThanOrEqual(2);
  });

  it('should group posts per month', () => {
    const result = postsPerMonth(posts);
    expect(Object.keys(result).length).toBeGreaterThan(0);
  });
});
