// The CLIENT model: the shape the components want to work with. It is ours, and it does not
// have to look like what the server sends. The server's shapes, and the functions that turn
// one into the other, are in user-dto.ts.

export interface User {
  /** Opaque: compared and put in URLs, never calculated with. */
  readonly id: string;
  readonly name: string;
  /** "@Bret": the server's `username`, already formatted for display. */
  readonly handle: string;
  readonly email: string;
  /** Flattened from the server's `address.city`. */
  readonly city: string;
  /** Flattened from the server's `company.name`. */
  readonly company: string;
}

export interface Post {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly body: string;
  /** A number here, even though the database stores it as text. */
  readonly likes: number;
  /** A real Date: JSON has no dates, so the server sends text. null if it sent none. */
  readonly publishedAt: Date | null;
}

/** What the page knows when it creates a post. The server chooses the id. */
export interface NewPost {
  readonly userId: string;
  readonly title: string;
  readonly body: string;
}
