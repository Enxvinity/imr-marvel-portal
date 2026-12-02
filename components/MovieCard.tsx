/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This component renders one movie tile inside the catalog grid.
 * Its inputs are a Movie object, a flag that marks the tile as the one currently
 * being edited, and a click handler supplied by the catalog. It processes the
 * movie by showing the poster with a release year badge, the title, the
 * franchise tag, and a short preview of the lead cast, and it wraps the whole
 * tile in a button so keyboard users can open it too. The output is an
 * accessible list item that calls onSelect with the movie when activated.
 */

"use client";

import PosterImage from "@/components/PosterImage";
import type { Movie } from "@/types/movie";

export interface MovieCardProps {
  movie: Movie;
  isHighlighted: boolean;
  onSelect: (movie: Movie) => void;
  eagerPoster?: boolean;
}

const LEAD_CAST_PREVIEW = 3;

export default function MovieCard({ movie, isHighlighted, onSelect, eagerPoster = false }: MovieCardProps) {
  const leadCast = movie.actors.slice(0, LEAD_CAST_PREVIEW).join(", ");

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(movie)}
        aria-label={`View details for ${movie.title} (${movie.release_year})`}
        className="group block w-full text-left"
      >
        {/* Poster frame */}
        <div
          className={`relative overflow-hidden rounded-md border bg-surface transition-colors ${
            isHighlighted ? "border-amber" : "border-line group-hover:border-line-strong"
          }`}
        >
          <PosterImage posterUrl={movie.poster_url} title={movie.title} priority={eagerPoster} />
          <span className="absolute left-2 top-2 rounded-sm bg-ink/85 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-text">
            {movie.release_year}
          </span>
          <span className="pointer-events-none absolute inset-0 rounded-md ring-0 ring-amber/0 transition group-hover:ring-1 group-hover:ring-amber/40" />
        </div>

        {/* Caption */}
        <div className="mt-2 space-y-0.5 px-0.5">
          <h3 className="line-clamp-1 text-sm font-semibold text-text group-hover:text-amber">{movie.title}</h3>
          <p className="line-clamp-1 text-xs text-muted" title={movie.actors.join(", ")}>
            {leadCast}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-faint">{movie.franchise}</p>
        </div>
      </button>
    </li>
  );
}
