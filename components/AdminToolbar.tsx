/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This component renders the admin-only toolbar above the movie
 * grid. Its inputs are a callback that opens the Add Movie drawer, a callback
 * that restores the default catalog, and a flag that says whether a restore is
 * already running. It processes clicks by opening the drawer immediately, but it
 * asks for a second confirming click before a restore because that action wipes
 * every current movie and reloads the saved Marvel snapshot. The output is a
 * compact bar with the Add Movie and Restore Default Catalog buttons, and the
 * parent only mounts it when the signed-in user is an admin.
 */

"use client";

import { useState } from "react";

export interface AdminToolbarProps {
  isRestoring: boolean;
  onAddMovie: () => void;
  onRestoreCatalog: () => void;
}

export default function AdminToolbar({ isRestoring, onAddMovie, onRestoreCatalog }: AdminToolbarProps) {
  const [isConfirmingRestore, setIsConfirmingRestore] = useState(false);

  function handleRestoreClick() {
    if (!isConfirmingRestore) {
      setIsConfirmingRestore(true);
      return;
    }
    setIsConfirmingRestore(false);
    onRestoreCatalog();
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-md border border-amber/30 bg-amber-soft px-3 py-2.5"
      aria-label="Admin tools"
      role="toolbar"
    >
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-widest text-amber">Admin tools</span>

      <button
        type="button"
        onClick={onAddMovie}
        className="rounded bg-amber px-3 py-1.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
      >
        Add movie
      </button>

      <button
        type="button"
        onClick={handleRestoreClick}
        disabled={isRestoring}
        className={`rounded border px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
          isConfirmingRestore
            ? "border-crimson bg-crimson text-white"
            : "border-line-strong text-text hover:border-amber/60"
        }`}
      >
        {isRestoring ? "Restoring..." : isConfirmingRestore ? "Confirm: replace all movies" : "Restore default catalog"}
      </button>

      {isConfirmingRestore && !isRestoring && (
        <button
          type="button"
          onClick={() => setIsConfirmingRestore(false)}
          className="rounded px-2 py-1.5 text-sm text-muted hover:text-text"
        >
          Cancel
        </button>
      )}

      <span className="ml-auto hidden text-xs text-muted lg:inline">
        Click any poster to edit or delete it.
      </span>
    </div>
  );
}
