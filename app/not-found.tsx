/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This page is shown whenever a visitor requests a URL that does
 * not exist in the IMR application. Its input is the unmatched request, which
 * Next.js routes here automatically after every other route fails to match. It
 * processes nothing beyond choosing a short, on-brand message so the experience
 * stays consistent with the rest of the site. The output is a centered notice
 * with a link back to the movie catalog, served with a 404 status code.
 */

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-amber">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-text">This reel is missing</h1>
      <p className="mt-2 text-sm text-muted">We could not find the page you asked for.</p>
      <Link href="/" className="mt-6 inline-block rounded bg-amber px-4 py-2 text-sm font-semibold text-ink hover:opacity-90">
        Back to the catalog
      </Link>
    </div>
  );
}
