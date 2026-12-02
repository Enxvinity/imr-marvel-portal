/*
 * Author: [Teammate Name: Micah Grace Ramos or Millie Julianne Padua]
 * Student ID: [Student ID]
 * Date: December 2026
 * Description: This component renders the search and filter controls that sit
 * above the movie grid. Its inputs are the full Movie array, the current
 * MovieFilters object, the number of movies that currently match, and a callback
 * for reporting changes. It processes the movie list to build the franchise and
 * release year dropdown options, and it turns every keystroke or selection into
 * a new MovieFilters object without touching the database. The output is a
 * search form with a text box, two dropdowns, a sort selector, a live result
 * count, and a reset button.
 */

"use client";

import { useMemo } from "react";
import {
  DEFAULT_MOVIE_FILTERS,
  getFranchiseOptions,
  getYearOptions,
  type MovieFilters,
  type MovieSortOrder,
} from "@/lib/movieFilters";
import type { Movie } from "@/types/movie";

export interface MovieFilterBarProps {
  movies: Movie[];
  filters: MovieFilters;
  resultCount: number;
  onFiltersChange: (nextFilters: MovieFilters) => void;
}

const SORT_OPTIONS: Array<{ value: MovieSortOrder; label: string }> = [
  { value: "year-desc", label: "Newest first" },
  { value: "year-asc", label: "Oldest first" },
  { value: "title-asc", label: "Title A to Z" },
];

const selectClassName =
  "h-9 rounded border border-line bg-surface px-2.5 text-sm text-text outline-none transition-colors hover:border-line-strong focus:border-amber";

export default function MovieFilterBar({ movies, filters, resultCount, onFiltersChange }: MovieFilterBarProps) {
  // Dropdown options are derived from whatever movies are currently loaded.
  const franchiseOptions = useMemo(() => getFranchiseOptions(movies), [movies]);
  const yearOptions = useMemo(() => getYearOptions(movies), [movies]);

  const isFiltered =
    filters.searchText !== DEFAULT_MOVIE_FILTERS.searchText ||
    filters.franchise !== DEFAULT_MOVIE_FILTERS.franchise ||
    filters.releaseYear !== DEFAULT_MOVIE_FILTERS.releaseYear ||
    filters.sortOrder !== DEFAULT_MOVIE_FILTERS.sortOrder;

  function updateFilter<TKey extends keyof MovieFilters>(key: TKey, value: MovieFilters[TKey]) {
    onFiltersChange({ ...filters, [key]: value });
  }

  return (
    <form
      role="search"
      onSubmit={(event) => event.preventDefault()}
      className="flex flex-col gap-3 border-y border-line py-3 md:flex-row md:items-center"
    >
      {/* Free text search across titles and actors */}
      <label className="relative flex-1">
        <span className="sr-only">Search by title or actor</span>
        <input
          type="search"
          value={filters.searchText}
          onChange={(event) => updateFilter("searchText", event.target.value)}
          placeholder="Search titles or actors"
          maxLength={100}
          className="h-9 w-full rounded border border-line bg-surface px-3 text-sm text-text placeholder:text-faint outline-none transition-colors hover:border-line-strong focus:border-amber"
        />
      </label>

      {/* Dropdown filters */}
      <div className="flex flex-wrap items-center gap-2">
        <label>
          <span className="sr-only">Franchise</span>
          <select
            value={filters.franchise}
            onChange={(event) => updateFilter("franchise", event.target.value)}
            className={selectClassName}
          >
            <option value="all">All franchises</option>
            {franchiseOptions.map((franchise) => (
              <option key={franchise} value={franchise}>
                {franchise}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="sr-only">Release year</span>
          <select
            value={filters.releaseYear}
            onChange={(event) => updateFilter("releaseYear", event.target.value)}
            className={selectClassName}
          >
            <option value="all">Any year</option>
            {yearOptions.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="sr-only">Sort order</span>
          <select
            value={filters.sortOrder}
            onChange={(event) => updateFilter("sortOrder", event.target.value as MovieSortOrder)}
            className={selectClassName}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {isFiltered && (
          <button
            type="button"
            onClick={() => onFiltersChange(DEFAULT_MOVIE_FILTERS)}
            className="h-9 rounded px-2.5 text-sm text-muted transition-colors hover:text-text"
          >
            Reset
          </button>
        )}
      </div>

      {/* Live result count for screen readers and sighted users */}
      <p className="text-xs tabular-nums text-faint md:ml-2" aria-live="polite">
        {resultCount} of {movies.length} films
      </p>
    </form>
  );
}
