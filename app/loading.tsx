/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file provides the instant loading state shown while the
 * movies page is being rendered on the server. Its input is the navigation
 * event itself, since Next.js displays this component automatically through a
 * React Suspense boundary. It processes nothing and instead renders a fixed set
 * of poster shaped placeholders that match the real grid layout, which keeps
 * the page from jumping when the data arrives. The output is a skeleton header
 * and a grid of pulsing 2:3 tiles.
 */

const SKELETON_TILE_COUNT = 15;

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading catalog">
      <div className="mb-6 h-10 w-64 animate-pulse rounded bg-surface" />
      <div className="mb-4 h-9 w-full animate-pulse rounded bg-surface" />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: SKELETON_TILE_COUNT }, (_, index) => (
          <li key={index}>
            <div className="aspect-[2/3] animate-pulse rounded-md border border-line bg-surface" />
            <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-surface" />
          </li>
        ))}
      </ul>
    </div>
  );
}
