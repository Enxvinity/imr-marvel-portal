/*
 * Author: [Teammate Name: Micah Grace Ramos or Millie Julianne Padua]
 * Student ID: [Student ID]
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
}

export default function MovieDetailModal({
  movie,
  canManage,
  isDeleting,
  onClose,
  onEdit,
  onDelete,
}: MovieDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const isOpen = movie !== null;
  const isConfirmingDelete = movie !== null && confirmingDeleteId === movie.id;

  // Keyboard and scroll handling while the dialog is open.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!movie) return null;

  return (
    <div className="fade-enter fixed inset-0 z-40 flex items-end justify-center bg-ink/80 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      {/* Backdrop click target */}
      <button type="button" aria-label="Close details" className="absolute inset-0 cursor-default" onClick={onClose} />

      <div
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
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="rounded border border-line px-2.5 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-text"
            >
              Close
            </button>
          </div>

          <section className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-faint">Cast</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {movie.actors.map((actorName) => (
                <li
                  key={actorName}
                  className="rounded-sm border border-line bg-surface-raised px-2 py-0.5 text-xs text-text"
                >
                  {actorName}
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
