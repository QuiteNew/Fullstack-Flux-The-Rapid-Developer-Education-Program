import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API } from '../data/api';
import { parsePosts } from '../data/dto';

@Component({
  selector: 'uacs-post-list',
  imports: [RouterLink, DatePipe],
  templateUrl: './post-list.html',
})
export class PostList {
  // ISO dates sort correctly as text, so the server can sort them: newest first.
  protected readonly posts = httpResource(() => ({ url: `${API}/posts`, params: { _sort: '-publishedAt' } }), {
    parse: parsePosts,
    defaultValue: [],
  });
}
