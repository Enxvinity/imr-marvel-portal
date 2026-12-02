/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This component is the slide-over drawer that administrators use
 * to add a new movie or edit an existing one while the grid stays visible
 * behind it. Its inputs are the drawer mode, the movie being edited (or null
 * when adding), the known franchise names for suggestions, and callbacks for
 * closing and for reporting a successful save. It processes what the admin
 * types by validating each field with the shared Zod schema on blur and again on
 * submit, then sending the clean data to the createMovie or updateMovie server
 * action, which validates it a second time on the server. The output is a form
 * with inline field errors, a live poster preview, and a status message, and on
 * success it hands the saved movie and a confirmation message to the parent.
 */

"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { createMovie, updateMovie } from "@/app/actions/movies";
import PosterImage from "@/components/PosterImage";
import {
  formValuesToCandidate,
  MOVIE_LIMITS,
  parseActorList,
  validateMovieInput,
  type MovieFormValues,
} from "@/lib/validation/movieSchema";
import type { Movie, MovieField, MovieFieldErrors } from "@/types/movie";

export type DrawerMode = "create" | "edit";

export interface MovieFormDrawerProps {
  mode: DrawerMode;
  movie: Movie | null;
  franchiseOptions: string[];
  onClose: () => void;
  onSaved: (savedMovie: Movie, message: string) => void;
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------
function buildInitialValues(movie: Movie | null): MovieFormValues {
  return {
    title: movie?.title ?? "",
    actors: movie?.actors.join(", ") ?? "",
    release_year: movie ? String(movie.release_year) : "",
    franchise: movie?.franchise ?? "Marvel Cinematic Universe",
    poster_url: movie?.poster_url ?? "",
    synopsis: movie?.synopsis ?? "",
  };
}

const inputClassName =
  "w-full rounded border bg-ink px-3 py-2 text-sm text-text placeholder:text-faint outline-none transition-colors focus:border-amber";

function fieldBorder(hasError: boolean): string {
  return hasError ? "border-crimson" : "border-line hover:border-line-strong";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function MovieFormDrawer({ mode, movie, franchiseOptions, onClose, onSaved }: MovieFormDrawerProps) {
  const formId = useId();
  const [formValues, setFormValues] = useState<MovieFormValues>(() => buildInitialValues(movie));
  const [fieldErrors, setFieldErrors] = useState<MovieFieldErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const parsedActorCount = parseActorList(formValues.actors).length;
  const heading = mode === "create" ? "Add a movie" : "Edit movie";

  // Escape closes the drawer unless a save is in flight.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  function handleChange(fieldName: keyof MovieFormValues, value: string) {
    setFormValues((previous) => ({ ...previous, [fieldName]: value }));
    // Clear a field's error as soon as the admin starts fixing it.
    if (fieldErrors[fieldName]) {
      setFieldErrors((previous) => ({ ...previous, [fieldName]: undefined }));
    }
  }

  /** Validates the whole form but only surfaces the message for one field. */
  function validateSingleField(fieldName: MovieField) {
    const validation = validateMovieInput(formValuesToCandidate(formValues));
    const message = validation.success ? undefined : validation.fieldErrors[fieldName];
    setFieldErrors((previous) => ({ ...previous, [fieldName]: message }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);

    // Client-side validation gives instant feedback before any network call.
    const validation = validateMovieInput(formValuesToCandidate(formValues));
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      setStatusMessage("Please fix the highlighted fields.");
      return;
    }

    // An edit whose movie disappeared (deleted elsewhere) must never become a create.
    if (mode === "edit" && !movie) {
      setStatusMessage("This movie no longer exists. Close the drawer to refresh the catalog.");
      return;
    }

    startSaving(async () => {
      try {
        const result = movie && mode === "edit" ? await updateMovie(movie.id, validation.data) : await createMovie(validation.data);

        if (result.ok && result.data) {
          onSaved(result.data, result.message);
          return;
        }
        setFieldErrors(result.fieldErrors ?? {});
        setStatusMessage(result.message);
      } catch {
        setStatusMessage("The server could not be reached. Check your connection and try again.");
      }
    });
  }

  function renderError(fieldName: MovieField) {
    const message = fieldErrors[fieldName];
    if (!message) return null;
    return (
      <p id={`${formId}-${fieldName}-error`} className="mt-1 text-xs text-crimson" role="alert">
        {message}
      </p>
    );
  }

  function describedBy(fieldName: MovieField, hintId?: string): string | undefined {
    const ids = [fieldErrors[fieldName] ? `${formId}-${fieldName}-error` : null, hintId ?? null].filter(Boolean);
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Light scrim keeps the grid visible behind the drawer */}
      <button
        type="button"
        aria-label="Close form"
        className="fade-enter absolute inset-0 cursor-default bg-ink/40"
        onClick={() => !isSaving && onClose()}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${formId}-heading`}
        className="drawer-enter relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl shadow-black/60"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-amber">Admin</p>
            <h2 id={`${formId}-heading`} className="font-display text-xl font-semibold text-text">
              {heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded border border-line px-2.5 py-1 text-sm text-muted transition-colors hover:text-text disabled:opacity-50"
          >
            Cancel
          </button>
        </div>

        {/* Form body */}
        <form id={formId} noValidate onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div>
            <label htmlFor={`${formId}-title`} className="mb-1 block text-xs font-semibold text-muted">
              Title <span className="text-crimson">*</span>
            </label>
            <input
              id={`${formId}-title`}
              value={formValues.title}
              onChange={(event) => handleChange("title", event.target.value)}
              onBlur={() => validateSingleField("title")}
              maxLength={MOVIE_LIMITS.titleMax + 20}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={describedBy("title")}
              className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.title))}`}
              placeholder="Iron Man"
            />
            {renderError("title")}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-year`} className="mb-1 block text-xs font-semibold text-muted">
                Release year <span className="text-crimson">*</span>
              </label>
              <input
                id={`${formId}-year`}
                inputMode="numeric"
                value={formValues.release_year}
                onChange={(event) => handleChange("release_year", event.target.value)}
                onBlur={() => validateSingleField("release_year")}
                maxLength={4}
                aria-invalid={Boolean(fieldErrors.release_year)}
                aria-describedby={describedBy("release_year")}
                className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.release_year))} tabular-nums`}
                placeholder="2008"
              />
              {renderError("release_year")}
            </div>

            <div>
              <label htmlFor={`${formId}-franchise`} className="mb-1 block text-xs font-semibold text-muted">
                Franchise <span className="text-crimson">*</span>
              </label>
              <input
                id={`${formId}-franchise`}
                list={`${formId}-franchise-options`}
                value={formValues.franchise}
                onChange={(event) => handleChange("franchise", event.target.value)}
                onBlur={() => validateSingleField("franchise")}
                maxLength={MOVIE_LIMITS.franchiseMax + 10}
                aria-invalid={Boolean(fieldErrors.franchise)}
                aria-describedby={describedBy("franchise")}
                className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.franchise))}`}
              />
              <datalist id={`${formId}-franchise-options`}>
                {franchiseOptions.map((franchise) => (
                  <option key={franchise} value={franchise} />
                ))}
              </datalist>
              {renderError("franchise")}
            </div>
          </div>

          <div>
            <label htmlFor={`${formId}-actors`} className="mb-1 block text-xs font-semibold text-muted">
              Actors <span className="text-crimson">*</span>
            </label>
            <textarea
              id={`${formId}-actors`}
              rows={3}
              value={formValues.actors}
              onChange={(event) => handleChange("actors", event.target.value)}
              onBlur={() => validateSingleField("actors")}
              aria-invalid={Boolean(fieldErrors.actors)}
              aria-describedby={describedBy("actors", `${formId}-actors-hint`)}
              className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.actors))} resize-y`}
              placeholder="Robert Downey Jr., Gwyneth Paltrow, Jeff Bridges"
            />
            <p id={`${formId}-actors-hint`} className="mt-1 text-xs text-faint">
              Separate names with commas. {parsedActorCount} {parsedActorCount === 1 ? "actor" : "actors"} detected.
            </p>
            {renderError("actors")}
          </div>

          <div>
            <label htmlFor={`${formId}-poster`} className="mb-1 block text-xs font-semibold text-muted">
              Poster URL
            </label>
            <div className="flex gap-3">
              <div className="w-16 shrink-0 overflow-hidden rounded border border-line">
                <PosterImage
                  posterUrl={/^https?:\/\//i.test(formValues.poster_url.trim()) ? formValues.poster_url.trim() : null}
                  title={formValues.title || "New movie"}
                />
              </div>
              <div className="flex-1">
                <input
                  id={`${formId}-poster`}
                  type="url"
                  value={formValues.poster_url}
                  onChange={(event) => handleChange("poster_url", event.target.value)}
                  onBlur={() => validateSingleField("poster_url")}
                  aria-invalid={Boolean(fieldErrors.poster_url)}
                  aria-describedby={describedBy("poster_url", `${formId}-poster-hint`)}
                  className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.poster_url))}`}
                  placeholder="https://image.tmdb.org/t/p/w500/..."
                />
                <p id={`${formId}-poster-hint`} className="mt-1 text-xs text-faint">
                  Optional. Must start with http:// or https://. A placeholder is shown if it fails to load.
                </p>
                {renderError("poster_url")}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor={`${formId}-synopsis`} className="mb-1 block text-xs font-semibold text-muted">
              Synopsis
            </label>
            <textarea
              id={`${formId}-synopsis`}
              rows={5}
              value={formValues.synopsis}
              onChange={(event) => handleChange("synopsis", event.target.value)}
              onBlur={() => validateSingleField("synopsis")}
              aria-invalid={Boolean(fieldErrors.synopsis)}
              aria-describedby={describedBy("synopsis")}
              className={`${inputClassName} ${fieldBorder(Boolean(fieldErrors.synopsis))} resize-y`}
              placeholder="A short plot summary."
            />
            <p className="mt-1 text-right text-xs tabular-nums text-faint">
              {formValues.synopsis.length} / {MOVIE_LIMITS.synopsisMax}
            </p>
            {renderError("synopsis")}
          </div>
        </form>

        {/* Footer with status and submit */}
        <div className="border-t border-line px-5 py-4">
          {statusMessage && (
            <p className="mb-3 rounded border border-crimson/40 bg-crimson-soft px-3 py-2 text-sm text-text" role="status">
              {statusMessage}
            </p>
          )}
          <button
            type="submit"
            form={formId}
            disabled={isSaving}
            className="w-full rounded bg-amber py-2.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isSaving ? "Saving..." : mode === "create" ? "Add movie" : "Save changes"}
          </button>
        </div>
      </aside>
    </div>
  );
}
