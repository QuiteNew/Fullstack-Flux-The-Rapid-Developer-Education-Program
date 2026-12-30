// Mapping the server's shape to the client's: pure functions, so plain tests, no TestBed.
import { parsePosts, parseUser, toNewPostDto, toPost, toUser } from './user-dto';

const fromJsonServer = {
  id: '1', name: 'Leanne Graham', username: 'Bret', email: 'Sincere@april.biz',
  address: { city: 'Gwenborough' }, company: { name: 'Romaguera-Crona' },
};

describe('mapping server data to the client model', () => {
  it('flattens and reformats a user', () => {
    expect(toUser(fromJsonServer)).toEqual({
      id: '1', name: 'Leanne Graham', handle: '@Bret', email: 'Sincere@april.biz',
      city: 'Gwenborough', company: 'Romaguera-Crona',
    });
  });

  it('gives the same client model for JSONPlaceholder, whose ids are numbers', () => {
    expect(toUser({ ...fromJsonServer, id: 1 })).toEqual(toUser(fromJsonServer));
  });

  it('turns likes from text into a number, and publishedAt into a Date', () => {
    const post = toPost({ id: '2', userId: 1, title: 't', body: '', likes: '100', publishedAt: '2026-09-04T02:30:00.000Z' });
    expect(post.likes).toBe(100);
    expect(post.userId).toBe('1');
    expect(post.publishedAt).toBeInstanceOf(Date);
    expect(post.publishedAt?.getUTCMonth()).toBe(8);    // September: months count from 0
  });

  it('is why sorting works: as text, "7" > "12" > "100"', () => {
    const raw = ['12', '100', '7'];
    expect([...raw].sort().reverse()).toEqual(['7', '12', '100']);              // "most liked", wrong
    const posts = parsePosts(raw.map((likes, i) => ({ id: String(i), userId: 1, title: '', body: '', likes })));
    expect(posts.map((p) => p.likes).sort((a, b) => b - a)).toEqual([100, 12, 7]); // right
  });

  it('fills in what JSONPlaceholder does not send', () => {
    const post = toPost({ id: 5, userId: 1, title: 't', body: '' });
    expect(post.likes).toBe(0);
    expect(post.publishedAt).toBeNull();
  });

  it('maps a new post back to the server shape', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    expect(toNewPostDto({ userId: '3', title: 'Hello', body: '' }, now)).toEqual({
      userId: 3, title: 'Hello', body: '', likes: '0', publishedAt: '2026-12-01T10:00:00.000Z',
    });
  });

  it('rejects data in the wrong shape with a clear error', () => {
    expect(() => parseUser({ id: 1, name: 'No username' })).toThrowError(/unexpected shape/);
    expect(() => parsePosts({ not: 'a list' })).toThrowError(/unexpected shape/);
  });
});
