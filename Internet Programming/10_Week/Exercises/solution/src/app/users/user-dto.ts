// The SERVER's shapes (DTOs, "data transfer objects") and the functions that map them to the
// client model in user.ts, and back.
//
// Why bother? The server's shape is decided by the server, and it is not always convenient:
//   - json-server sends ids as strings ("1"), but foreign keys as numbers (userId: 1);
//   - JSONPlaceholder sends everything as numbers;
//   - our database keeps likes as text ("12"), and dates are always text in JSON;
//   - address and company are nested objects we only need one field of.
// One pure function per direction (Lecture 06) absorbs all of that. Components never see a DTO,
// and if the server changes, only this file changes.
import { NewPost, Post, User } from './user';

type Id = string | number;   // json-server: string; JSONPlaceholder: number

export interface UserDto {
  readonly id: Id;
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly address: { readonly city: string };
  readonly company: { readonly name: string };
}

export interface PostDto {
  readonly id: Id;
  readonly userId: Id;
  readonly title: string;
  readonly body: string;
  readonly likes?: string | number;      // text in our db; missing on JSONPlaceholder
  readonly publishedAt?: string;         // ISO 8601 text; missing on JSONPlaceholder
}

/** What we POST. The server ignores any id we send (json-server 1.x), so we send none. */
export interface NewPostDto {
  readonly userId: number;               // a number, or json-server's ?userId= filter will not find it
  readonly title: string;
  readonly body: string;
  readonly likes: string;
  readonly publishedAt: string;
}

// ---- server → client ----

export function toUser(dto: UserDto): User {
  return {
    id: String(dto.id),
    name: dto.name,
    handle: `@${dto.username}`,
    email: dto.email,
    city: dto.address.city,
    company: dto.company.name,
  };
}

export function toPost(dto: PostDto): Post {
  const likes = Number(dto.likes ?? 0);
  const publishedAt = dto.publishedAt === undefined ? null : new Date(dto.publishedAt);
  return {
    id: String(dto.id),
    userId: String(dto.userId),
    title: dto.title,
    body: dto.body,
    likes: Number.isFinite(likes) ? likes : 0,
    publishedAt: publishedAt !== null && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
  };
}

// ---- client → server ----

export function toNewPostDto(post: NewPost, now: Date): NewPostDto {
  return {
    userId: Number(post.userId),
    title: post.title,
    body: post.body,
    likes: '0',                          // the database's convention: likes as text
    publishedAt: now.toISOString(),
  };
}

// ---- checking what arrived ----
// HttpClient's get<T>() and httpResource's parse give us data that TypeScript has not checked
// (Lecture 05: typed, but not validated). These look at the parts we rely on before mapping,
// so a wrong shape becomes a clear error instead of "undefined" deep inside a template.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
const isId = (value: unknown): value is Id => typeof value === 'string' || typeof value === 'number';

function isUserDto(value: unknown): value is UserDto {
  return (
    isRecord(value) && isId(value['id']) && typeof value['name'] === 'string' &&
    typeof value['username'] === 'string' && isRecord(value['address']) && isRecord(value['company'])
  );
}

function isPostDto(value: unknown): value is PostDto {
  return isRecord(value) && isId(value['id']) && isId(value['userId']) && typeof value['title'] === 'string';
}

export function parseUser(raw: unknown): User {
  if (!isUserDto(raw)) throw new Error('The server sent a user in an unexpected shape.');
  return toUser(raw);
}

export function parseUsers(raw: unknown): User[] {
  if (!Array.isArray(raw)) throw new Error('The server did not send a list of users.');
  return raw.map(parseUser);
}

export function parsePosts(raw: unknown): Post[] {
  if (!Array.isArray(raw) || !raw.every(isPostDto)) throw new Error('The server sent posts in an unexpected shape.');
  return raw.map(toPost);
}
