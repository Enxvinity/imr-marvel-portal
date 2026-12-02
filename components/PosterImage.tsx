/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This component displays a movie poster and swaps in a designed
 * fallback when the artwork is missing or fails to load. Its inputs are the
 * poster URL (which may be null), the movie title, and optional sizing classes
 * from the parent. It processes those props by rendering a lazy loaded image and
 * listening for the browser error event, which flips a piece of state so the
 * fallback replaces the broken image without any console noise. The output is
 * either the poster image or a typographic placeholder showing the title
 * initials, both filling a 2:3 frame.
 */

"use client";

import { useEffect, useRef, useState } from "react";

export interface PosterImageProps {
  posterUrl: string | null;
  title: string;
  className?: string;
  priority?: boolean;
}

/** Builds up to two initials from a title, ignoring a leading "The". */
function getTitleInitials(title: string): string {
  const significantWords = title
    .replace(/^the\s+/i, "")
    .split(/[\s:]+/)
    .filter((word) => /[a-z0-9]/i.test(word));
  return significantWords
    .slice(0, 2)
    .map((word) => word.replace(/[^a-z0-9]/gi, "").charAt(0).toUpperCase())
    .join("");
}

export default function PosterImage({ posterUrl, title, className = "", priority = false }: PosterImageProps) {
  // Remember which URL failed so a new URL (after an edit) gets a fresh attempt.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showFallback = !posterUrl || failedUrl === posterUrl;
  const imageRef = useRef<HTMLImageElement>(null);

  // An image can fail before React hydrates and attaches onError, so check the
  // element once on mount and treat a finished load with no pixels as a failure.
  useEffect(() => {
    const imageElement = imageRef.current;
    if (imageElement && posterUrl && imageElement.complete && imageElement.naturalWidth === 0) {
      setFailedUrl(posterUrl);
    }
  }, [posterUrl]);

  if (showFallback) {
    return (
      <div
        role="img"
        aria-label={`${title} poster unavailable`}
        className={`flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-surface-raised to-ink p-3 text-center ${className}`}
      >
        <span className="font-display text-3xl font-semibold text-amber/80">{getTitleInitials(title) || "?"}</span>
        <span className="line-clamp-3 text-xs leading-snug text-muted">{title}</span>
        <span className="mt-1 text-[10px] uppercase tracking-widest text-faint">No poster</span>
      </div>
    );
  }

  return (
    <img
      ref={imageRef}
      src={posterUrl}
      alt={`${title} poster`}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailedUrl(posterUrl)}
      className={`aspect-[2/3] w-full object-cover ${className}`}
    />
  );
}
