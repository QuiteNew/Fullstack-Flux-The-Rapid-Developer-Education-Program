import { maxLength, min, minLength, required, schema } from '@angular/forms/signals';
import { PostChanges } from '../data/models';

export const emptyPost: PostChanges = { title: '', body: '', likes: 0 };

export const postSchema = schema<PostChanges>((p) => {
  required(p.title, { message: 'A post needs a title.' });
  minLength(p.title, 5, { message: 'Use at least 5 characters.' });
  maxLength(p.title, 120, { message: 'Keep it under 120 characters.' });

  required(p.body, { message: 'Write something.' });
  maxLength(p.body, 2000, { message: 'Keep it under 2000 characters.' });

  // likes is a number in the model, and an <input type="number"> edits it as a number.
  min(p.likes, 0, { message: 'Likes cannot be negative.' });
});
