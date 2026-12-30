// =============================================================================================
// Exercise 6: a feature "written by an AI assistant", to be REVIEWED, not copied.
// The prompt was: "Add a page that searches posts by title and highlights the match."
// It compiles, and it seems to work in a quick try. REVIEW.md, next to this file, is the review.
// Every problem below is deliberate; find them before you read it.
// =============================================================================================
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';

@Component({
  selector: 'uacs-post-search',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './post-search.html',
})
export class PostSearch {
  results: any[] = [];
  loading = false;
  term = '';

  constructor(private http: HttpClient) {}

  search(event: any) {
    this.term = event.target.value;
    this.loading = true;
    this.http.get('http://localhost:3000/posts?title:contains=' + this.term).subscribe((data: any) => {
      this.results = data.sort((a: any, b: any) => (a.likes < b.likes ? 1 : -1));
      this.loading = false;
    });
  }

  highlight(title: string) {
    return title.replace(new RegExp(this.term, 'gi'), (match) => '<mark>' + match + '</mark>');
  }
}
