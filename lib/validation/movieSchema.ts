/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file holds the single Zod schema that validates every movie
 * an admin adds or edits, and it is shared by the browser form and the server
 * actions. Its inputs are raw form values, such as a comma-separated actor
 * string and a year typed as text, or an already structured MovieInput object.
 * It processes those values by trimming text, splitting and cleaning the actor
 * list, coercing the year to an integer, and checking every rule (lengths, year
 * range 1944 to 2030, http or https poster URL). The outputs are either a clean
 * MovieInput ready for the database or a map of human readable messages keyed
 * by field name, so the form can show each error next to the right input.
 */

import { z } from "zod";
import type { MovieFieldErrors, MovieInput } from "@/types/movie";

// ---------------------------------------------------------------------------
// Validation limits (kept in one place so the UI can show them as hints)
// ---------------------------------------------------------------------------
export const MOVIE_LIMITS = {
  titleMax: 150,
  yearMin: 1944,
  yearMax: 2030,
  actorsMax: 30,
  actorNameMax: 80,
  franchiseMax: 60,
  synopsisMax: 2000,
  posterUrlMax: 500,
} as const;

/** Splits "A, B ,, C" into ["A", "B", "C"], dropping blanks and duplicates. */
export function parseActorList(rawActors: string): string[] {
  const seenNames = new Set<string>();
  const cleanedNames: string[] = [];
  for (const piece of rawActors.split(",")) {
    const actorName = piece.replace(/\s+/g, " ").trim();
    const dedupeKey = actorName.toLowerCase();
    if (actorName.length > 0 && !seenNames.has(dedupeKey)) {
      seenNames.add(dedupeKey);
      cleanedNames.push(actorName);
    }
  }
  return cleanedNames;
}

// ---------------------------------------------------------------------------
// Field schemas
// ---------------------------------------------------------------------------
const titleSchema = z
  .string({ error: "Title is required." })
  .trim()
  .min(1, "Title is required.")
  .max(MOVIE_LIMITS.titleMax, `Title must be ${MOVIE_LIMITS.titleMax} characters or fewer.`);

const releaseYearSchema = z
  .number({ error: "Release year must be a whole number." })
  .int("Release year must be a whole number.")
  .min(MOVIE_LIMITS.yearMin, `Release year must be ${MOVIE_LIMITS.yearMin} or later.`)
  .max(MOVIE_LIMITS.yearMax, `Release year must be ${MOVIE_LIMITS.yearMax} or earlier.`);

const actorsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Actor names cannot be empty.")
      .max(MOVIE_LIMITS.actorNameMax, `Each actor name must be ${MOVIE_LIMITS.actorNameMax} characters or fewer.`),
    { error: "Add at least one actor." },
  )
  .min(1, "Add at least one actor, separated by commas.")
  .max(MOVIE_LIMITS.actorsMax, `List at most ${MOVIE_LIMITS.actorsMax} actors.`);

const franchiseSchema = z
  .string({ error: "Franchise is required." })
  .trim()
  .min(1, "Franchise is required.")
  .max(MOVIE_LIMITS.franchiseMax, `Franchise must be ${MOVIE_LIMITS.franchiseMax} characters or fewer.`);

const posterUrlSchema = z
  .string()
  .trim()
  .max(MOVIE_LIMITS.posterUrlMax, "Poster URL is too long.")
  .refine((value) => {
    if (value === "") return true;
    try {
      const parsedUrl = new URL(value);
      return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
    } catch {
      return false;
    }
  }, "Poster URL must be a valid http or https link.")
  .transform((value) => (value === "" ? null : value));

const synopsisSchema = z
  .string()
  .trim()
  .max(MOVIE_LIMITS.synopsisMax, `Synopsis must be ${MOVIE_LIMITS.synopsisMax} characters or fewer.`);

// ---------------------------------------------------------------------------
// Composite schemas
// ---------------------------------------------------------------------------

/** Validates a structured MovieInput (server actions and the restore snapshot). */
export const movieInputSchema = z.object({
  title: titleSchema,
  actors: actorsSchema,
  release_year: releaseYearSchema,
  franchise: franchiseSchema,
  // A missing or null poster is treated as an empty string, which becomes null.
  poster_url: z.preprocess((value) => value ?? "", posterUrlSchema),
  synopsis: synopsisSchema.default(""),
});

/** The raw string values the drawer form collects before conversion. */
export interface MovieFormValues {
  title: string;
  actors: string;
  release_year: string;
  franchise: string;
  poster_url: string;
  synopsis: string;
}

/** Converts raw form strings into the structured shape the schema expects. */
export function formValuesToCandidate(formValues: MovieFormValues) {
  const trimmedYear = formValues.release_year.trim();
  return {
    title: formValues.title,
    actors: parseActorList(formValues.actors),
    release_year: /^-?\d+$/.test(trimmedYear) ? Number(trimmedYear) : Number.NaN,
    franchise: formValues.franchise,
    poster_url: formValues.poster_url,
    synopsis: formValues.synopsis,
  };
}

export type MovieValidationResult =
  | { success: true; data: MovieInput }
  | { success: false; fieldErrors: MovieFieldErrors };

/** Runs the schema and flattens Zod issues into one message per field. */
export function validateMovieInput(candidate: unknown): MovieValidationResult {
  const parseResult = movieInputSchema.safeParse(candidate);
  if (parseResult.success) {
    return { success: true, data: parseResult.data };
  }

  const fieldErrors: MovieFieldErrors = {};
  for (const issue of parseResult.error.issues) {
    const fieldName = issue.path[0] as keyof MovieFieldErrors | undefined;
    if (fieldName && !fieldErrors[fieldName]) {
      fieldErrors[fieldName] = issue.message;
    }
  }
  return { success: false, fieldErrors };
}
