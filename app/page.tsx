/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This is the movies list page served at the root URL. Its inputs
 * are the visitor's auth cookies and the rows in public.movies, both read on the
 * server for every request so the list is always current. It processes those
 * inputs by loading the catalog and the signed-in user in parallel and then
 * computing small summary figures for the page header. The output is a server
 * rendered header with catalog statistics followed by the interactive
 * MovieCatalog component, which shows every movie's title, actors, release
 * year, poster, and franchise, plus add, edit, and delete controls for admins.
 */

import MovieCatalog from "@/components/MovieCatalog";
import { getSessionUser } from "@/lib/auth";
import { fetchAllMovies } from "@/lib/movies";

// Movies change whenever an admin edits them, so never serve a static copy.
export const dynamic = "force-dynamic";

export default async function MoviesPage() {
  const [{ movies, errorMessage }, sessionUser] = await Promise.all([fetchAllMovies(), getSessionUser()]);

  // Header statistics
  const releaseYears = movies.map((movie) => movie.release_year);
  const earliestYear = releaseYears.length > 0 ? Math.min(...releaseYears) : null;
  const latestYear = releaseYears.length > 0 ? Math.max(...releaseYears) : null;
  const franchiseCount = new Set(movies.map((movie) => movie.franchise)).size;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-amber">The IMR catalog</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            Marvel on the shelf
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Every title, its cast, and its release year. Select a poster for the full details.
          </p>
        </div>

        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-faint">Films</dt>
            <dd className="font-display text-2xl tabular-nums text-text">{movies.length}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-faint">Franchises</dt>
            <dd className="font-display text-2xl tabular-nums text-text">{franchiseCount}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-faint">Span</dt>
            <dd className="font-display text-2xl tabular-nums text-text">
              {earliestYear && latestYear ? `${earliestYear} to ${latestYear}` : "None"}
            </dd>
          </div>
        </dl>
      </header>

      {!sessionUser && (
        <p className="mb-4 text-xs text-faint">
          You are browsing as a guest. Administrators can sign in to add, edit, or delete titles.
        </p>
      )}

      <MovieCatalog movies={movies} user={sessionUser} loadError={errorMessage} />
    </div>
  );
}
