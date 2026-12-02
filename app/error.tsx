/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This is the route level error boundary for the IMR application.
 * Its inputs are the Error object thrown by any page or component below the
 * root layout and a reset function supplied by Next.js. It processes the error
 * by logging it to the browser console for debugging while showing visitors a
 * calm message instead of a blank screen or a stack trace. The output is a
 * friendly panel with a Try again button that re-renders the failed segment.
 */

"use client";

import { useEffect } from "react";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-crimson">Projector jam</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-text">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">The page hit an unexpected problem. Your catalog data is safe.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded bg-amber px-4 py-2 text-sm font-semibold text-ink hover:opacity-90"
      >
        Try again
      </button>
    </div>
  );
}
