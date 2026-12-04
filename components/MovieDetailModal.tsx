/*
 * Author: Millie Julianne Padua
 * Student ID: 000730113
 * Date: December 2026
 * Description: This component shows the full details of one movie in a dialog
 * that opens when a poster is clicked. Its inputs are the selected Movie (or
 * null when nothing is open), a flag saying whether the viewer may manage the
 * catalog, and callbacks for closing, editing, deleting, moving to the previous
 * or next film, and selecting an actor. It processes those props by rendering
 * the large poster, title, year, franchise, clickable cast list, and synopsis,
 * and by handling the keyboard: Escape closes, the arrow keys move between
 * films, and Tab stays trapped inside the dialog until it closes. When the
 * dialog closes, focus returns to the poster that opened it, and a delete
 * always needs a second confirming click. The output is an accessible modal
 * dialog, with Edit and Delete buttons rendered only for administrators.
 */

"use client";

import { useEffect, useRef, useState } from "react";
import PosterImage from "@/components/PosterImage";
import type { Movie } from "@/types/movie";

export interface MovieDetailModalProps {
  movie: Movie | null;
  canManage: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onEdit: (movie: Movie) => void;
  onDelete: (movie: Movie) => void;
  /** Shows the previous film in the current list (button and Left arrow key). */
  onPrevious?: () => void;
  /** Shows the next film in the current list (button and Right arrow key). */
  onNext?: () => void;
  /** Filters the catalog to films featuring the clicked actor. */
  onActorSelect?: (actorName: string) => void;
}

// ---------------------------------------------------------------------------
// Focus trap: keeps Tab and Shift+Tab inside the open dialog
// ---------------------------------------------------------------------------
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/** Wraps focus from the last focusable element to the first, and back again. */
function trapFocus(event: KeyboardEvent, dialog: HTMLElement) {
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable.at(-1) ?? first;
  const active = document.activeElement;
  const focusIsOutside = !dialog.contains(active);

  if (event.shiftKey && (active === first || focusIsOutside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || focusIsOutside)) {
    event.preventDefault();
    first.focus();
  }
}

export default function MovieDetailModal({
  movie,
  canManage,
  isDeleting,
  onClose,
  onEdit,
  onDelete,
  onPrevious,
  onNext,
  onActorSelect,
}: MovieDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // The element that had focus before the modal opened, usually a poster.
  const openerRef = useRef<HTMLElement | null>(null);
  // The latest callbacks, so the keyboard effect below does not need to re-run
  // (and steal focus back to Close) every time the parent re-renders.
  const handlersRef = useRef({ onClose, onPrevious, onNext, isDeleting });
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const isOpen = movie !== null;
  const isConfirmingDelete = movie !== null && confirmingDeleteId === movie.id;

  // Keep the handler ref current after every render.
  useEffect(() => {
    handlersRef.current = { onClose, onPrevious, onNext, isDeleting };
  });

  // Keyboard, focus, and scroll handling while the dialog is open.
  useEffect(() => {
    if (!isOpen) return;

    // Remember who opened the dialog so focus can go back there when it closes.
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      const { onClose, onPrevious, onNext, isDeleting } = handlersRef.current;

      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && onPrevious && !isDeleting) {
        event.preventDefault();
        onPrevious();
      } else if (event.key === "ArrowRight" && onNext && !isDeleting) {
        event.preventDefault();
        onNext();
      } else if (event.key === "Tab" && dialogRef.current) {
        trapFocus(event, dialogRef.current);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      // Return focus to the poster that opened the dialog, if it is still on the page.
      const opener = openerRef.current;
      if (opener && opener.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!movie) return null;

  return (
    <div className="fade-enter fixed inset-0 z-40 flex items-end justify-center bg-ink/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      {/* Backdrop click target */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close details"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="movie-detail-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-lg border border-line bg-surface sm:flex-row sm:rounded-lg"
      >
        {/* Poster column */}
        <div className="hidden w-64 shrink-0 border-r border-line bg-ink sm:block">
          <PosterImage posterUrl={movie.poster_url} title={movie.title} priority />
        </div>

        {/* Detail column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start gap-3">
            {/* Compact poster for narrow screens where the poster column is hidden */}
            <div className="w-20 shrink-0 overflow-hidden rounded border border-line sm:hidden">
              <PosterImage posterUrl={movie.poster_url} title={movie.title} priority />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber">{movie.franchise}</p>
              <h2 id="movie-detail-title" className="mt-1 font-display text-2xl font-semibold leading-tight text-text">
                {movie.title}
              </h2>
              <p className="mt-1 text-sm tabular-nums text-muted">{movie.release_year}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Previous and Next buttons only appear when the parent provides the handlers */}
              {onPrevious && (
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={isDeleting}
                  aria-label="Previous movie"
                  title="Previous movie (Left arrow)"
                  className="rounded border border-line px-2 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text disabled:opacity-50"
                >
                  &larr;
                </button>
              )}

              {onNext && (
                <button
                  type="button"
                  onClick={onNext}
                  disabled={isDeleting}
                  aria-label="Next movie"
                  title="Next movie (Right arrow)"
                  className="rounded border border-line px-2 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text disabled:opacity-50"
                >
                  &rarr;
                </button>
              )}

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="rounded border border-line px-2.5 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text"
              >
                Close
              </button>
            </div>
          </div>

          {/* Cast: each name becomes a filter button when onActorSelect is provided */}
          <section className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-faint">Cast</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {movie.actors.map((actorName) => (
                <li key={actorName}>
                  {onActorSelect ? (
                    <button
                      type="button"
                      onClick={() => onActorSelect(actorName)}
                      title={`Show films with ${actorName}`}
                      className="rounded-sm border border-line bg-surface-raised px-2 py-0.5 text-xs text-text transition-colors hover:border-amber hover:text-amber"
                    >
                      {actorName}
                    </button>
                  ) : (
                    <span className="block rounded-sm border border-line bg-surface-raised px-2 py-0.5 text-xs text-text">
                      {actorName}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Synopsis */}

          <section className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-faint">Synopsis</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {movie.synopsis || "No synopsis has been added for this film yet."}
            </p>
          </section>

          {/* Admin-only controls */}
          {canManage && (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => onEdit(movie)}
                disabled={isDeleting}
                className="rounded bg-amber px-3.5 py-1.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Edit movie
              </button>

              {isConfirmingDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => onDelete(movie)}
                    disabled={isDeleting}
                    className="rounded bg-crimson px-3.5 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Confirm delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDeleteId(null)}
                    disabled={isDeleting}
                    className="rounded px-3 py-1.5 text-sm text-muted hover:text-text"
                  >
                    Keep it
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDeleteId(movie.id)}
                  className="rounded border border-crimson/60 px-3.5 py-1.5 text-sm font-semibold text-crimson transition-colors hover:bg-crimson-soft"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
