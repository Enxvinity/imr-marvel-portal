/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file contains the server side query that loads the movie
 * catalog for the home page. Its input is the request scoped Supabase client,
 * which runs as either a guest or the signed-in user. It processes the request
 * by selecting every column the UI needs from public.movies, ordered by release
 * year and then title, and it converts any database error, or missing Supabase
 * settings, into a readable message instead of letting the page crash. The output is an object holding the
 * Movie array and an optional error string that the page can display.
 */

import { hasSupabaseEnv, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Movie } from "@/types/movie";

const MOVIE_COLUMNS =
  "id, tmdb_id, title, actors, release_year, franchise, poster_url, synopsis, created_at, updated_at";

export async function fetchAllMovies(): Promise<{ movies: Movie[]; errorMessage: string | null }> {
  // A deployment without Supabase settings shows a clear banner, not a crash.
  if (!hasSupabaseEnv()) return { movies: [], errorMessage: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("movies")
    .select(MOVIE_COLUMNS)
    .order("release_year", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    return { movies: [], errorMessage: `The catalog could not be loaded (${error.message}).` };
  }
  return { movies: (data ?? []) as Movie[], errorMessage: null };
}
