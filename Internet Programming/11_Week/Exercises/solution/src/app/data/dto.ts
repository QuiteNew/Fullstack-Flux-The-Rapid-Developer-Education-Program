// The SERVER's shapes and the pure functions between them and the client model (Lecture 10).
// New in Lecture 11: mapping in the other direction, for what the forms send.
import { Post, PostChanges, Registration, User } from './models';

type Id = string | number;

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
  readonly likes?: string | number;
  readonly publishedAt?: string;
}

/** POST /users. No id (the server chooses), and no password: see toNewUserDto. */
export type NewUserDto = Omit<UserDto, 'id'>;

/** PATCH /posts/{id}: only the fields that change, in the server's conventions. */
export interface PostPatchDto {
  readonly title: string;
  readonly body: string;
  readonly likes: string;    // the database keeps likes as text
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

/**
 * The password is deliberately NOT sent. json-server would store it in plain text in a JSON
 * file that anyone can GET. A real backend receives it over HTTPS and stores only a hash
 * (Lecture 12). The form still checks it, because that part is the client's job.
 */
export function toNewUserDto(registration: Registration): NewUserDto {
  return {
    name: registration.name.trim(),
    username: registration.username.trim(),
    email: registration.email.trim(),
    address: { city: registration.city.trim() },
    company: { name: '' },
  };
}

export function toPostPatchDto(changes: PostChanges): PostPatchDto {
  return { title: changes.title.trim(), body: changes.body.trim(), likes: String(changes.likes) };
}

// ---- checking what arrived (typed, but not validated: Lecture 05) ----

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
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

export function parsePost(raw: unknown): Post {
  if (!isPostDto(raw)) throw new Error('The server sent a post in an unexpected shape.');
  return toPost(raw);
}

export function parsePosts(raw: unknown): Post[] {
  if (!Array.isArray(raw)) throw new Error('The server did not send a list of posts.');
  return raw.map(parsePost);
}
