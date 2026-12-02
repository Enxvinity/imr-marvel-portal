/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file holds the pure functions that search, filter, and sort
 * the movie grid on the client. Its inputs are the full Movie array and a
 * MovieFilters object describing the search text, franchise, year, and sort
 * order the visitor picked in the filter bar. It processes the list by matching
 * the search text against titles and actor names, keeping only the chosen
 * franchise and year, and then sorting the survivors without mutating the
 * original array. The outputs are the filtered Movie array plus helpers that
 * derive the franchise and year options shown in the filter dropdowns.
 */

import type { Movie } from "@/types/movie";

export type MovieSortOrder = "year-asc" | "year-desc" | "title-asc";

export interface MovieFilters {
  searchText: string;
  franchise: string;
  releaseYear: string;
  sortOrder: MovieSortOrder;
}

export const DEFAULT_MOVIE_FILTERS: MovieFilters = {
  searchText: "",
  franchise: "all",
  releaseYear: "all",
  sortOrder: "year-desc",
};

/** Returns the sorted list of distinct franchises present in the catalog. */
export function getFranchiseOptions(movies: Movie[]): string[] {
  return Array.from(new Set(movies.map((movie) => movie.franchise))).sort((a, b) => a.localeCompare(b));
}

/** Returns distinct release years, newest first. */
export function getYearOptions(movies: Movie[]): number[] {
  return Array.from(new Set(movies.map((movie) => movie.release_year))).sort((a, b) => b - a);
}

/** Applies search, franchise, year, and sort to a copy of the list. */
export function applyMovieFilters(movies: Movie[], filters: MovieFilters): Movie[] {
  const needle = filters.searchText.trim().toLowerCase();

  const matchingMovies = movies.filter((movie) => {
    const matchesSearch =
      needle === "" ||
      movie.title.toLowerCase().includes(needle) ||
      movie.actors.some((actorName) => actorName.toLowerCase().includes(needle));
    const matchesFranchise = filters.franchise === "all" || movie.franchise === filters.franchise;
    const matchesYear = filters.releaseYear === "all" || String(movie.release_year) === filters.releaseYear;
    return matchesSearch && matchesFranchise && matchesYear;
  });

  return matchingMovies.sort((first, second) => {
    if (filters.sortOrder === "title-asc") return first.title.localeCompare(second.title);
    const yearDifference = first.release_year - second.release_year;
    const orderedDifference = filters.sortOrder === "year-asc" ? yearDifference : -yearDifference;
    return orderedDifference !== 0 ? orderedDifference : first.title.localeCompare(second.title);
  });
}
