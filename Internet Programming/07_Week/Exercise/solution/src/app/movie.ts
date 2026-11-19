// The shape of one entry in public/movies.json — shared by the legacy and the modern version.
export interface Movie {
  id: number;
  title: string;
  year: number;
  rating: number;
  genres: string[];
}
