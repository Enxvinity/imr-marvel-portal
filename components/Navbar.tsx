/*
 * Author: Micah Grace Ramos
 * Student ID: 000861299
 * Date: December 2026
 * Description: This component renders the static navigation bar shown at the
 * top of every IMR page. Its inputs are two typed props: the signed-in user (or
 * null for a guest) and the server action that signs the user out. It processes
 * those props together with the current URL path to highlight the active link,
 * show a role badge and a role hint ("Editing enabled" or "Read only"), and
 * choose between a Sign in link and a Sign out button. On small screens it
 * collapses the links and account controls into a menu that closes on route
 * changes and on the Escape key, returning focus to the menu button. The output
 * is a sticky header element with the IMR brand mark, navigation links, and the
 * account controls.
 */

"use client";

import { useEffect, useRef, useState } from "react";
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

const MOBILE_MENU_ID = "mobile-menu";

export default function Navbar({ user, signOutAction }: NavbarProps) {
  const currentPath = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Mobile menu state: remember the path the menu was opened on. When the route
  // changes the stored path no longer matches, so the menu closes by itself.
  const [menuOpenedAtPath, setMenuOpenedAtPath] = useState<string | null>(null);
  const isMenuOpen = menuOpenedAtPath === currentPath;

  function toggleMenu() {
    setMenuOpenedAtPath(isMenuOpen ? null : currentPath);
  }

  function closeMenu() {
    setMenuOpenedAtPath(null);
  }

  // Escape key: while the menu is open, Escape closes it and moves keyboard
  // focus back to the menu button so the user does not lose their place.
  useEffect(() => {
    if (!isMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpenedAtPath(null);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6" aria-label="Main">
        {/* Brand mark */}
        <Link href="/" className="flex items-center gap-2.5" aria-label="IMR home" onClick={closeMenu}>
          <span className="grid h-7 w-9 place-items-center rounded-sm bg-crimson font-display text-sm font-bold tracking-wider text-white">
            IMR
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-text sm:inline">
            Internet Movies Rental
          </span>
        </Link>

        {/* Primary links (sm and up) */}
        <ul className="hidden items-center gap-1 text-sm sm:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <NavLink link={link} currentPath={currentPath} />
            </li>
          ))}
        </ul>

        {/* Account area (sm and up) */}
        <div className="ml-auto hidden items-center gap-3 text-sm sm:flex">
          <AccountControls user={user} signOutAction={signOutAction} currentPath={currentPath} />
        </div>

        {/* Mobile role badge and menu button (below sm) */}
        <div className="ml-auto flex items-center gap-3 sm:hidden">
          <RoleBadge user={user} />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={toggleMenu}
            aria-expanded={isMenuOpen}
            aria-controls={MOBILE_MENU_ID}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="grid h-8 w-9 place-items-center rounded border border-line text-text transition-colors hover:border-line-strong"
          >
            <MenuIcon isOpen={isMenuOpen} />
          </button>
        </div>
      </nav>

      {/* Mobile menu panel (below sm) */}
      {isMenuOpen && (
        <div id={MOBILE_MENU_ID} className="border-t border-line bg-surface sm:hidden">
          <ul className="mx-auto max-w-7xl px-4 py-2 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <NavLink link={link} currentPath={currentPath} onNavigate={closeMenu} isBlock />
              </li>
            ))}
          </ul>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-sm">
            <AccountControls
              user={user}
              signOutAction={signOutAction}
              currentPath={currentPath}
              onNavigate={closeMenu}
              isMobile
            />
          </div>
        </div>
      )}
    </header>
  );
}

interface NavLinkProps {
  link: NavLinkItem;
  currentPath: string;
  onNavigate?: () => void;
  isBlock?: boolean;
}

// Single navigation link: highlights itself when it matches the current path.
// In the mobile panel it fills the full row so it is easy to tap.
function NavLink({ link, currentPath, onNavigate, isBlock = false }: NavLinkProps) {
  const isActive = currentPath === link.href;

  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={`rounded px-2.5 py-1.5 transition-colors ${isBlock ? "block py-2" : ""} ${
        isActive ? "text-text" : "text-muted hover:text-text"
      }`}
    >
      {link.label}
    </Link>
  );
}

interface RoleBadgeProps {
  user: SessionUser | null;
}

// Role badge: amber for admins, neutral for members, faint for guests.
function RoleBadge({ user }: RoleBadgeProps) {
  if (!user) {
    return (
      <span className="rounded-sm border border-line-strong px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-faint">
        Guest
      </span>
    );
  }

  const isAdmin = user.role === "admin";
  return (
    <span
      className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${
        isAdmin ? "border-amber/50 bg-amber-soft text-amber" : "border-line-strong bg-surface text-muted"
      }`}
    >
      {isAdmin ? "Admin" : "Member"}
    </span>
  );
}

interface RoleHintProps {
  user: SessionUser;
}

// Role hint: tells signed-in users what their role allows them to do.
function RoleHint({ user }: RoleHintProps) {
  const isAdmin = user.role === "admin";
  return (
    <span
      className={`rounded-sm border px-2 py-0.5 text-[11px] ${
        isAdmin ? "border-success/40 text-success" : "border-line-strong text-muted"
      }`}
    >
      {isAdmin ? "Editing enabled" : "Read only"}
    </span>
  );
}

interface AccountControlsProps {
  user: SessionUser | null;
  signOutAction: () => Promise<void>;
  currentPath: string;
  onNavigate?: () => void;
  isMobile?: boolean;
}

// Account controls: email, role badge, role hint, and Sign out for signed-in
// users, or the Guest badge and Sign in link for visitors. The mobile panel
// reuses this block but skips the badge, which already shows beside the menu
// button.
function AccountControls({ user, signOutAction, currentPath, onNavigate, isMobile = false }: AccountControlsProps) {
  if (!user) {
    return (
      <>
        {!isMobile && <RoleBadge user={user} />}
        <Link
          href="/login"
          onClick={onNavigate}
          aria-current={currentPath === "/login" ? "page" : undefined}
          className="rounded bg-amber px-3 py-1.5 font-semibold text-ink transition-opacity hover:opacity-90"
        >
          Sign in
        </Link>
      </>
    );
  }

  return (
    <>
      <span
        className={`max-w-56 truncate text-muted ${isMobile ? "w-full" : "hidden md:inline"}`}
        title={user.email}
      >
        {user.email}
      </span>
      {!isMobile && <RoleBadge user={user} />}
      <RoleHint user={user} />
      <form action={signOutAction}>
        <button
          type="submit"
          className="rounded border border-line px-3 py-1.5 text-muted transition-colors hover:border-line-strong hover:text-text"
        >
          Sign out
        </button>
      </form>
    </>
  );
}

interface MenuIconProps {
  isOpen: boolean;
}

// Menu icon: three lines when closed, an X when open. Drawn inline so no icon
// package is needed.
function MenuIcon({ isOpen }: MenuIconProps) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      {isOpen ? (
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
      )}
    </svg>
  );
}
