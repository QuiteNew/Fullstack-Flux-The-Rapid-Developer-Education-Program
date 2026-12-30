// The tests we want: each one states a concrete expected value, worked out by hand, and the
// edge cases are there on purpose. `npm run mutate` shows that these notice every planted bug.
import { Post } from '../data/models';
import { averageLikes, mostLiked, postsPerMonth, totalLikes } from './post-stats';

const post = (id: string, likes: number, publishedAt: string | null): Post => ({
  id, userId: '1', title: `Post ${id}`, body: '', likes,
  publishedAt: publishedAt === null ? null : new Date(publishedAt),
});

const posts = [
  post('a', 10, '2026-09-01T10:00:00Z'),
  post('b', 30, '2026-09-10T10:00:00Z'),
  post('c', 20, '2026-10-05T10:00:00Z'),
  post('d', 30, '2026-09-30T23:30:00Z'),   // ties with b, and is newer; late on the last day of September
  post('e', 5, null),                      // never published
];

describe('post-stats', () => {
  it('totalLikes adds them up, and is 0 for no posts', () => {
    expect(totalLikes(posts)).toBe(95);
    expect(totalLikes([])).toBe(0);
  });

  it('averageLikes rounds to one decimal, and is 0 (not NaN) for no posts', () => {
    expect(averageLikes(posts)).toBe(19);
    expect(averageLikes([post('x', 1, null), post('y', 2, null), post('z', 2, null)])).toBe(1.7);
    expect(averageLikes([])).toBe(0);
  });

  it('mostLiked sorts by likes, newest first on a tie, and takes exactly n', () => {
    expect(mostLiked(posts, 3).map((p) => p.id)).toEqual(['d', 'b', 'c']);
    expect(mostLiked(posts, 10).map((p) => p.id)).toEqual(['d', 'b', 'c', 'a', 'e']);
    expect(mostLiked(posts, 0)).toEqual([]);
  });

  it('mostLiked does not reorder the list it was given', () => {
    // A fresh list, NOT the shared `posts`: an earlier test may already have sorted that one
    // (if the code sorts in place), and then this test could not see the change.
    // The first version of this test made exactly that mistake; `npm run mutate` caught it.
    const list = [post('x', 1, null), post('y', 3, null), post('z', 2, null)];
    mostLiked(list, 2);
    expect(list.map((p) => p.id)).toEqual(['x', 'y', 'z']);
  });

  it('postsPerMonth counts in UTC and skips unpublished posts', () => {
    expect(postsPerMonth(posts)).toEqual({ '2026-09': 3, '2026-10': 1 });
  });
});
