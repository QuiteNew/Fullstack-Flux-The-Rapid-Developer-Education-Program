import { Routes } from '@angular/router';
import { AboutMe } from './about-me';
import { LegacyMovieListComponent } from './legacy/movie-list.component';
import { MovieList } from './modern/movie-list';

export const routes: Routes = [
  { path: '', component: AboutMe, title: 'About me' },
  { path: 'legacy', component: LegacyMovieListComponent, title: 'Movies (legacy)' },
  { path: 'modern', component: MovieList, title: 'Movies (modern)' },
];
