/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file defines the shared TypeScript types that describe IMR
 * movies, user roles, and the results returned by server actions. Its inputs are
 * the column shapes of the "movies" and "profiles" tables in Supabase. It
 * processes those shapes into strict interfaces and union types so that every
 * component, server action, and script agrees on the same field names. The
 * outputs are exported types such as Movie, MovieInput, SessionUser, and
 * ActionResult, which the compiler uses to catch mismatched data at build time.
 */

// ---------------------------------------------------------------------------
// Roles and the signed-in user
// ---------------------------------------------------------------------------

/** The two roles stored in public.profiles.role. */
export type UserRole = "admin" | "user";

/** The minimal user information the UI needs to decide what to render. */
export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
}

// ---------------------------------------------------------------------------
// Movies
// ---------------------------------------------------------------------------

/** A movie row exactly as it is read from public.movies. */
export interface Movie {
  id: string;
  tmdb_id: number | null;
  title: string;
  actors: string[];
  release_year: number;
  franchise: string;
  poster_url: string | null;
  synopsis: string;
  created_at: string;
  updated_at: string;
}

/** The editable fields an admin submits when adding or editing a movie. */
export interface MovieInput {
  title: string;
  actors: string[];
  release_year: number;
  franchise: string;
  poster_url: string | null;
  synopsis: string;
}

/** One entry in data/marvel-default.json, the restorable catalog snapshot. */
export interface MovieSeedRecord extends MovieInput {
  tmdb_id: number;
}

// ---------------------------------------------------------------------------
// Server action results
// ---------------------------------------------------------------------------

/** Field names that can carry a validation message back to the form. */
export type MovieField = keyof MovieInput;

/** Per-field validation messages keyed by form field name. */
export type MovieFieldErrors = Partial<Record<MovieField, string>>;

/** The uniform result every mutating server action returns to the client. */
export interface ActionResult<TData = undefined> {
  ok: boolean;
  message: string;
  fieldErrors?: MovieFieldErrors;
  data?: TData;
}
