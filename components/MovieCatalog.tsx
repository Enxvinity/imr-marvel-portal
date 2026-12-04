/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This component is the interactive heart of the movies list page
 * and coordinates every piece of the catalog user interface. Its inputs are the
 * Movie array loaded on the server, the signed-in user (or null), and an
 * optional error message from the server query. It processes user activity
 * with React hooks: it filters the list in memory, tracks which movie is open in
 * the detail modal or the edit drawer, lets the modal step to the previous or
 * next film in the filtered list or filter by a clicked actor, and calls the
 * delete and restore server actions inside transitions before refreshing the
 * server data. The output is
 * the filter bar, the admin toolbar (admins only), the poster grid, the detail
 * modal, the form drawer, and a status banner that reports each result.
 */

"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMovie, restoreDefaultCatalog } from "@/app/actions/movies";
import AdminToolbar from "@/components/AdminToolbar";
import MovieCard from "@/components/MovieCard";
import MovieDetailModal from "@/components/MovieDetailModal";
import MovieFilterBar from "@/components/MovieFilterBar";
import MovieFormDrawer, { type DrawerMode } from "@/components/MovieFormDrawer";
import { applyMovieFilters, DEFAULT_MOVIE_FILTERS, getFranchiseOptions, type MovieFilters } from "@/lib/movieFilters";
import type { Movie, SessionUser } from "@/types/movie";

export interface MovieCatalogProps {
  movies: Movie[];
  user: SessionUser | null;
  loadError: string | null;
}

interface DrawerState {
  mode: DrawerMode;
  movieId: string | null;
  openCount: number;
}

interface StatusBanner {
  tone: "success" | "error";
  text: string;
}

const EAGER_POSTER_COUNT = 10;

export default function MovieCatalog({ movies, user, loadError }: MovieCatalogProps) {
  const router = useRouter();
  const isAdmin = user?.role === "admin";

  // -------------------------------------------------------------------------
  // UI state
  // -------------------------------------------------------------------------
  const [filters, setFilters] = useState<MovieFilters>(DEFAULT_MOVIE_FILTERS);
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [drawerState, setDrawerState] = useState<DrawerState | null>(null);
  const [statusBanner, setStatusBanner] = useState<StatusBanner | null>(null);
  const [isDeleting, startDeleting] = useTransition();
  const [isRestoring, startRestoring] = useTransition();

  // Local copy of the catalog so a successful add, edit, delete, or restore is
  // reflected instantly. When fresh server props arrive they replace the copy
  // (React's recommended "adjust state when a prop changes" pattern).
  const [catalogMovies, setCatalogMovies] = useState<Movie[]>(movies);
  const [lastServerMovies, setLastServerMovies] = useState<Movie[]>(movies);
  if (movies !== lastServerMovies) {
    setLastServerMovies(movies);
    setCatalogMovies(movies);
  }

  // Derived data: always computed from the latest server props.
  const visibleMovies = useMemo(() => applyMovieFilters(catalogMovies, filters), [catalogMovies, filters]);
  const franchiseOptions = useMemo(() => getFranchiseOptions(catalogMovies), [catalogMovies]);
  const selectedMovie = useMemo(
    () => catalogMovies.find((movie) => movie.id === selectedMovieId) ?? null,
    [catalogMovies, selectedMovieId],
  );
  // Position of the open movie inside the filtered list, for Previous and Next.
  const selectedIndex = useMemo(
    () => (selectedMovieId ? visibleMovies.findIndex((movie) => movie.id === selectedMovieId) : -1),
    [visibleMovies, selectedMovieId],
  );
  const previousMovie = selectedIndex > 0 ? (visibleMovies.at(selectedIndex - 1) ?? null) : null;
  const nextMovie =
    selectedIndex >= 0 && selectedIndex < visibleMovies.length - 1 ? (visibleMovies.at(selectedIndex + 1) ?? null) : null;
  const drawerMovie = useMemo(
    () => (drawerState?.movieId ? (catalogMovies.find((movie) => movie.id === drawerState.movieId) ?? null) : null),
    [catalogMovies, drawerState],
  );

  // Status banners fade out on their own after a few seconds.
  useEffect(() => {
    if (!statusBanner) return;
    const timerId = window.setTimeout(() => setStatusBanner(null), 5000);
    return () => window.clearTimeout(timerId);
  }, [statusBanner]);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------
  const closeDetail = useCallback(() => setSelectedMovieId(null), []);
  const closeDrawer = useCallback(() => setDrawerState(null), []);

  // Clicking a cast name in the modal shows every film featuring that actor.
  function handleActorSelect(actorName: string) {
    setFilters({ ...DEFAULT_MOVIE_FILTERS, sortOrder: filters.sortOrder, searchText: actorName });
    setSelectedMovieId(null);
  }

  function openCreateDrawer() {
    setSelectedMovieId(null);
    setDrawerState((previous) => ({ mode: "create", movieId: null, openCount: (previous?.openCount ?? 0) + 1 }));
  }

  function openEditDrawer(movie: Movie) {
    setSelectedMovieId(null);
    setDrawerState((previous) => ({ mode: "edit", movieId: movie.id, openCount: (previous?.openCount ?? 0) + 1 }));
  }

  function handleSaved(savedMovie: Movie, message: string) {
    setDrawerState(null);
    setCatalogMovies((previous) => {
      const alreadyListed = previous.some((movie) => movie.id === savedMovie.id);
      return alreadyListed
        ? previous.map((movie) => (movie.id === savedMovie.id ? savedMovie : movie))
        : [...previous, savedMovie];
    });
    setStatusBanner({ tone: "success", text: message });
    setSelectedMovieId(savedMovie.id);
    router.refresh();
  }

  function handleDelete(movie: Movie) {
    startDeleting(async () => {
      try {
        const result = await deleteMovie(movie.id);
        setStatusBanner({ tone: result.ok ? "success" : "error", text: result.message });
        if (result.ok) {
          setSelectedMovieId(null);
          setCatalogMovies((previous) => previous.filter((catalogMovie) => catalogMovie.id !== movie.id));
          router.refresh();
        }
      } catch {
        setStatusBanner({ tone: "error", text: "The server could not be reached. Please try again." });
      }
    });
  }

  function handleRestore() {
    startRestoring(async () => {
      try {
        const result = await restoreDefaultCatalog();
        setStatusBanner({ tone: result.ok ? "success" : "error", text: result.message });
        if (result.ok) {
          setSelectedMovieId(null);
          setFilters(DEFAULT_MOVIE_FILTERS);
          if (result.data) setCatalogMovies(result.data.movies);
          router.refresh();
        }
      } catch {
        setStatusBanner({ tone: "error", text: "The server could not be reached. Please try again." });
      }
    });
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-4">
      {isAdmin && (
        <AdminToolbar isRestoring={isRestoring} onAddMovie={openCreateDrawer} onRestoreCatalog={handleRestore} />
      )}

      {statusBanner && (
        <p
          role="status"
          className={`fade-enter rounded border px-3 py-2 text-sm ${
            statusBanner.tone === "success"
              ? "border-success/40 bg-success/10 text-text"
              : "border-crimson/50 bg-crimson-soft text-text"
          }`}
        >
          {statusBanner.text}
        </p>
      )}

      {loadError && (
        <p role="alert" className="rounded border border-crimson/50 bg-crimson-soft px-3 py-2 text-sm text-text">
          {loadError}
        </p>
      )}

      <MovieFilterBar
        movies={catalogMovies}
        filters={filters}
        resultCount={visibleMovies.length}
        onFiltersChange={setFilters}
      />

      {/* Poster grid */}
      {visibleMovies.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {visibleMovies.map((movie, index) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              isHighlighted={drawerState?.movieId === movie.id}
              onSelect={(clickedMovie) => setSelectedMovieId(clickedMovie.id)}
              eagerPoster={index < EAGER_POSTER_COUNT}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-md border border-dashed border-line px-6 py-16 text-center">
          <p className="font-display text-lg text-text">
            {catalogMovies.length === 0 ? "The catalog is empty." : "No films match these filters."}
          </p>
          <p className="mt-1 text-sm text-muted">
            {catalogMovies.length === 0
              ? isAdmin
                ? "Use Restore default catalog or Add movie to get started."
                : "Check back soon for new titles."
              : "Try a different search or reset the filters."}
          </p>
        </div>
      )}

      <MovieDetailModal
        movie={selectedMovie}
        canManage={isAdmin}
        isDeleting={isDeleting}
        onClose={closeDetail}
        onEdit={openEditDrawer}
        onDelete={handleDelete}
        onPrevious={previousMovie ? () => setSelectedMovieId(previousMovie.id) : undefined}
        onNext={nextMovie ? () => setSelectedMovieId(nextMovie.id) : undefined}
        onActorSelect={handleActorSelect}
      />

      {isAdmin && drawerState && (
        <MovieFormDrawer
          key={`${drawerState.mode}-${drawerState.movieId ?? "new"}-${drawerState.openCount}`}
          mode={drawerState.mode}
          movie={drawerMovie}
          franchiseOptions={franchiseOptions}
          onClose={closeDrawer}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
