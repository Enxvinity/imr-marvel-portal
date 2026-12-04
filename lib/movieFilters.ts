/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file holds the pure functions that search, filter, and sort
 * the movie grid on the client. Its inputs are the full Movie array and a
 * MovieFilters object describing the search text, franchise, decade, year, and
 * sort order the visitor picked in the filter bar. It processes the list by
 * matching the search text against titles and actor names, keeping only the
 * chosen franchise, decade, and year, and then sorting the survivors without
 * mutating the original array. The outputs are the filtered Movie array plus
 * helpers that derive the franchise, decade, and year options shown in the
 * filter bar.
 */

import type { Movie } from "@/types/movie";

// ---------------------------------------------------------------------------
// Filter model
// ---------------------------------------------------------------------------
export type MovieSortOrder = "year-asc" | "year-desc" | "title-asc";

export interface MovieFilters {
  searchText: string;
  franchise: string;
  /** "all" or the first year of a decade, such as "2000". */
  decade: string;
  releaseYear: string;
  sortOrder: MovieSortOrder;
}

export const DEFAULT_MOVIE_FILTERS: MovieFilters = {
  searchText: "",
  franchise: "all",
  decade: "all",
  releaseYear: "all",
  sortOrder: "year-desc",
};

// ---------------------------------------------------------------------------
// Option helpers for the filter bar
// ---------------------------------------------------------------------------

/** Returns the first year of the decade a year falls in, for example 2008 to 2000. */
export function getDecadeStart(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** Returns the sorted list of distinct franchises present in the catalog. */
export function getFranchiseOptions(movies: Movie[]): string[] {
  return Array.from(new Set(movies.map((movie) => movie.franchise))).sort((a, b) => a.localeCompare(b));
}

/** Returns distinct release years, newest first. */
export function getYearOptions(movies: Movie[]): number[] {
  return Array.from(new Set(movies.map((movie) => movie.release_year))).sort((a, b) => b - a);
}

/** Returns the distinct decades that contain at least one film, oldest first. */
export function getDecadeOptions(movies: Movie[]): number[] {
  return Array.from(new Set(movies.map((movie) => getDecadeStart(movie.release_year)))).sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------
// Filtering and sorting
// ---------------------------------------------------------------------------

/** Applies search, franchise, decade, year, and sort to a copy of the list. */
export function applyMovieFilters(movies: Movie[], filters: MovieFilters): Movie[] {
  const needle = filters.searchText.trim().toLowerCase();

  const matchingMovies = movies.filter((movie) => {
    const matchesSearch =
      needle === "" ||
      movie.title.toLowerCase().includes(needle) ||
      movie.actors.some((actorName) => actorName.toLowerCase().includes(needle));
    const matchesFranchise = filters.franchise === "all" || movie.franchise === filters.franchise;
    const matchesDecade =
      filters.decade === "all" || String(getDecadeStart(movie.release_year)) === filters.decade;
    const matchesYear = filters.releaseYear === "all" || String(movie.release_year) === filters.releaseYear;
    return matchesSearch && matchesFranchise && matchesDecade && matchesYear;
  });

  return matchingMovies.sort((first, second) => {
    if (filters.sortOrder === "title-asc") return first.title.localeCompare(second.title);
    const yearDifference = first.release_year - second.release_year;
    const orderedDifference = filters.sortOrder === "year-asc" ? yearDifference : -yearDifference;
    return orderedDifference !== 0 ? orderedDifference : first.title.localeCompare(second.title);
  });
}
