/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file defines the server actions that add, edit, delete, and
 * restore movies in the IMR catalog. Their inputs are the values submitted from
 * the movie drawer or toolbar, such as a candidate MovieInput object or a movie
 * id, along with the auth cookies of the person who clicked the button. Each
 * action processes the request by confirming the caller is an admin, validating
 * the data again with the shared Zod schema (never trusting the browser), and
 * then running the query as that user so Row Level Security gives a second,
 * independent check. The output is a uniform ActionResult with a success flag,
 * a friendly message, and field level errors, and successful writes revalidate
 * the home page so every visitor sees the new catalog.
 */

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import defaultCatalog from "@/data/marvel-default.json";
import { requireAdmin } from "@/lib/auth";
import { fetchAllMovies } from "@/lib/movies";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { movieInputSchema, validateMovieInput } from "@/lib/validation/movieSchema";
import type { ActionResult, Movie } from "@/types/movie";

const movieIdSchema = z.uuid({ error: "That movie id is not valid." });

// ---------------------------------------------------------------------------
// Error translation: turn Postgres codes into messages a person can act on
// ---------------------------------------------------------------------------
function describeDatabaseError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "42501":
      return "Permission denied. Only administrators can change the catalog.";
    case "23514":
      return "The database rejected this movie because a value is outside the allowed range.";
    case "23505":
      return "A movie with the same TMDB id already exists.";
    case "22P02":
      return "One of the values has the wrong format.";
    default:
      return "Something went wrong while saving. Please try again.";
  }
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------
export async function createMovie(candidate: unknown): Promise<ActionResult<Movie>> {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return { ok: false, message: adminCheck.message };

  const validation = validateMovieInput(candidate);
  if (!validation.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: validation.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("movies").insert(validation.data).select().single();
  if (error) return { ok: false, message: describeDatabaseError(error) };

  revalidatePath("/");
  return { ok: true, message: `"${validation.data.title}" was added to the catalog.`, data: data as Movie };
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------
export async function updateMovie(movieId: unknown, candidate: unknown): Promise<ActionResult<Movie>> {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return { ok: false, message: adminCheck.message };

  const parsedId = movieIdSchema.safeParse(movieId);
  if (!parsedId.success) return { ok: false, message: "That movie id is not valid." };

  const validation = validateMovieInput(candidate);
  if (!validation.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: validation.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("movies")
    .update(validation.data)
    .eq("id", parsedId.data)
    .select();
  if (error) return { ok: false, message: describeDatabaseError(error) };

  // RLS hides rows the caller may not touch, so zero rows means "not allowed or gone".
  if (!data || data.length === 0) {
    return { ok: false, message: "That movie no longer exists or you are not allowed to edit it." };
  }

  revalidatePath("/");
  return { ok: true, message: `"${validation.data.title}" was updated.`, data: data[0] as Movie };
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------
export async function deleteMovie(movieId: unknown): Promise<ActionResult> {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return { ok: false, message: adminCheck.message };

  const parsedId = movieIdSchema.safeParse(movieId);
  if (!parsedId.success) return { ok: false, message: "That movie id is not valid." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("movies").delete().eq("id", parsedId.data).select("title");
  if (error) return { ok: false, message: describeDatabaseError(error) };
  if (!data || data.length === 0) {
    return { ok: false, message: "That movie was already removed or you are not allowed to delete it." };
  }

  revalidatePath("/");
  return { ok: true, message: `"${data[0].title}" was deleted.` };
}

// ---------------------------------------------------------------------------
// Restore the default Marvel catalog from data/marvel-default.json
// ---------------------------------------------------------------------------
const snapshotSchema = z
  .array(movieInputSchema.extend({ tmdb_id: z.number().int().positive() }))
  .min(1, "The default catalog snapshot is empty.");

export async function restoreDefaultCatalog(): Promise<ActionResult<{ restoredCount: number; movies: Movie[] }>> {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return { ok: false, message: adminCheck.message };

  const snapshot = snapshotSchema.safeParse(defaultCatalog);
  if (!snapshot.success) {
    return { ok: false, message: "The default catalog file is invalid. Re-run the seed script to rebuild it." };
  }

  // A single RPC call replaces the catalog inside one database transaction.
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("restore_movie_catalog", { payload: snapshot.data });
  if (error) return { ok: false, message: describeDatabaseError(error) };

  const restoredCount = typeof data === "number" ? data : snapshot.data.length;
  const { movies } = await fetchAllMovies();
  revalidatePath("/");
  return {
    ok: true,
    message: `Default catalog restored with ${restoredCount} movies.`,
    data: { restoredCount, movies },
  };
}
