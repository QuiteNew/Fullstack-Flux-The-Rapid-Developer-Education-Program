// The CLIENT model, as in Lecture 10: what the components work with. The server's shapes and the
// mapping functions are in dto.ts.

export interface User {
  readonly id: string;
  readonly name: string;
  readonly handle: string;   // "@Bret"
  readonly email: string;
  readonly city: string;
  readonly company: string;
}

export interface Post {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly body: string;
  readonly likes: number;
  readonly publishedAt: Date | null;
}

/** What the registration form produces. The password never leaves the browser in this app. */
export interface Registration {
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly city: string;
  readonly password: string;
  readonly confirmPassword: string;
}

/** What the edit form can change on a post. */
export interface PostChanges {
  readonly title: string;
  readonly body: string;
  readonly likes: number;
}
