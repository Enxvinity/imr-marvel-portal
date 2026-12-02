/*
 * Author: [Teammate Name: Micah Grace Ramos or Millie Julianne Padua]
 * Student ID: [Student ID]
 * Date: December 2026
 * Description: This component renders the static navigation bar shown at the
 * top of every IMR page. Its inputs are two typed props: the signed-in user (or
 * null for a guest) and the server action that signs the user out. It processes
 * those props together with the current URL path to highlight the active link,
 * show a role badge that tells admins and standard users apart, and choose
 * between a Sign in link and a Sign out button. The output is a sticky header
 * element with the IMR brand mark, navigation links, and the account controls.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionUser } from "@/types/movie";

export interface NavbarProps {
  user: SessionUser | null;
  signOutAction: () => Promise<void>;
}

interface NavLinkItem {
  href: string;
  label: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { href: "/", label: "Catalog" },
  { href: "/#contact", label: "Contact" },
];

export default function Navbar({ user, signOutAction }: NavbarProps) {
  const currentPath = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6" aria-label="Main">
        {/* Brand mark */}
        <Link href="/" className="flex items-center gap-2.5" aria-label="IMR home">
          <span className="grid h-7 w-9 place-items-center rounded-sm bg-crimson font-display text-sm font-bold tracking-wider text-white">
            IMR
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-text sm:inline">
            Internet Movies Rental
          </span>
        </Link>

        {/* Primary links */}
        <ul className="flex items-center gap-1 text-sm">
          {NAV_LINKS.map((link) => {
            const isActive = currentPath === link.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded px-2.5 py-1.5 transition-colors ${
                    isActive ? "text-text" : "text-muted hover:text-text"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Account area */}
        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="hidden max-w-[14rem] truncate text-muted md:inline" title={user.email}>
                {user.email}
              </span>
              <span
                className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${
                  user.role === "admin"
                    ? "border-amber/50 bg-amber-soft text-amber"
                    : "border-line-strong bg-surface text-muted"
                }`}
              >
                {user.role === "admin" ? "Admin" : "Member"}
              </span>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="rounded border border-line px-3 py-1.5 text-muted transition-colors hover:border-line-strong hover:text-text"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <span className="rounded-sm border border-line-strong px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-faint">
                Guest
              </span>
              <Link
                href="/login"
                aria-current={currentPath === "/login" ? "page" : undefined}
                className="rounded bg-amber px-3 py-1.5 font-semibold text-ink transition-opacity hover:opacity-90"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
