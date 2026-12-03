/*
 * Author: Millie Julianne Padua
 * Student ID: 000730113
 * Date: December 2026
 * Description: This component shows the full details of one movie in a dialog
 * that opens when a poster is clicked. Its inputs are the selected Movie (or
 * null when nothing is open), a flag saying whether the viewer may manage the
 * catalog, and callbacks for closing, editing, and deleting. It processes those
 * props by rendering the large poster, title, year, franchise, complete actor
 * list, and synopsis, by closing on the Escape key or a backdrop click, and by
 * asking for a second click before a delete is sent. The output is an accessible
 * modal dialog, with Edit and Delete buttons rendered only for administrators.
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
  onPrevious?: () => void; //left arrow, when clicked will show the previous movie
  onNext?: () => void; //right arrow, when clicked will show the next movie
  onActorSelect?: (actorName: string) => void; //when clicked, will go to 
}

// Tab function, inside the dialog

const Focusable_Selector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

// This will allow pressing Tab or Shift Tab in the keyboard to stay within the dialog box 
function trapFocus(event: KeyboardEvent, dialog: HTMLElement) {
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(Focusable_Selector));
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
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
  // The Latest callbacks, so the keyboard effect below doesn't need to re-run
  // (and steal focus back to Close) every time the parent re-renders.
  const handlersRef = useRef({ onClose, onPrevious, onNext, isDeleting });
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const isOpen = movie !== null;
  const isConfirmingDelete = movie !== null && confirmingDeleteId === movie.id;

  useEffect(() => {
    handlersRef.current = { onClose, onPrevious, onNext, isDeleting };
  });

  // Keyboard, focus, and scroll handling while the dialog is open.
  useEffect(() => {
    if (!isOpen) return;

    // to remember who opened the ref, so focus can return/go back when closed.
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
      //Return focus to the poster that opened the modal (if it's still on the page)
      const opener = openerRef.current;
      if (opener && opener.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!movie) return null;

  return (
    <div className="fade-enter fixed inset-0 z-40 flex items-end justify-center bg-ink/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      {/* Backdrop click target */}
      <button type="button" tabIndex={-1} aria-label="Close details" className="absolute inset-0 cursor-default" onClick={onClose} />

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

              {/* Prev and Next buttons only appear when the parent provides the handlers */}

              {onPrevious && ( 
                <button type="button" onClick={onPrevious} disabled={isDeleting} aria-label="Previous movie"
                className="rounded border border-line px-2 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text disabled:opacity-50">
                ←
                </button>  
              )}

              {onNext && ( 
                <button type="button" onClick={onNext} disabled={isDeleting} aria-label="Next movie"
                className="rounded border border-line px-2 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text disabled:opacity-50">
                →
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

          <section className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-faint">Cast</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {movie.actors.map((actorName) => (
                <li
                  key={actorName}>
                    {onActorSelect ? (
                    <button
                    type="button"
                    onClick={() => onActorSelect(actorName)}
                    title={`Show films with ${actorName}`}
                    className="rounded-sm border border-line bg-surgace-raised px-2 py-0.5 text-xs text-text transition-colors hover:border-amber hover:text-amber">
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
                className="rounded bg-amber px-3.5 py-1.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-50">
                Edit movie
              </button>

              {isConfirmingDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => onDelete(movie)}
                    disabled={isDeleting}
                    className="rounded bg-crimson px-3.5 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                    {isDeleting ? "Deleting..." : "Confirm delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDeleteId(null)}
                    disabled={isDeleting}
                    className="rounded px-3 py-1.5 text-sm text-muted hover:text-text">
                    Keep it
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDeleteId(movie.id)}
                  className="rounded border border-crimson/60 px-3.5 py-1.5 text-sm font-semibold text-crimson transition-colors hover:bg-crimson-soft">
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
