/*
 * Author: Micah Grace Ramos
 * Student ID: 000861299
 * Date: December 2026
 * Description: This client component renders the site footer with the
 * Internet Movies Rental Company details on every page. Its inputs are a typed
 * CompanyInfo prop holding the name, tagline, address, phone, email, and hours,
 * plus the current year for the copyright line. It processes those props into
 * four columns for the brand summary, the visit address, the contact links, and
 * the quick links, turning the phone and email into tel: and mailto: links so
 * they work on phones. A Back to top button scrolls smoothly to the top of the
 * page, or jumps there when the visitor prefers reduced motion. The output is a
 * semantic footer element with an address block, quick links, and a copyright
 * notice.
 */

"use client";

import Link from "next/link";
import type { CompanyInfo } from "@/lib/company";

export interface FooterProps {
  company: CompanyInfo;
  currentYear: number;
}

interface QuickLinkItem {
  href: string;
  label: string;
}

const QUICK_LINKS: QuickLinkItem[] = [
  { href: "/", label: "Catalog" },
  { href: "/login", label: "Sign in" },
];

export default function Footer({ company, currentYear }: FooterProps) {
  const phoneHref = `tel:${company.phone.replace(/[^\d+]/g, "")}`;

  // Back to top: smooth scroll by default, but respect the reduced motion
  // setting so the page jumps instead of animating for those visitors.
  function scrollToTop() {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {/* Brand summary */}
        <section aria-labelledby="footer-company">
          <h2 id="footer-company" className="font-display text-lg font-semibold text-text">
            {company.name} <span className="text-crimson">({company.shortName})</span>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{company.tagline}</p>
          <p className="mt-2 text-sm text-faint">Renting heroes since {company.foundedYear}.</p>
        </section>

        {/* Visit address */}
        <section aria-labelledby="footer-visit">
          <h2 id="footer-visit" className="text-xs font-semibold uppercase tracking-widest text-amber">
            Visit
          </h2>
          <address className="mt-3 text-sm not-italic leading-relaxed text-muted">
            {company.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="mt-2 text-sm text-faint">{company.hours}</p>
        </section>

        {/* Contact */}
        <section id="contact" aria-labelledby="footer-contact" className="scroll-mt-20">
          <h2 id="footer-contact" className="text-xs font-semibold uppercase tracking-widest text-amber">
            Contact
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>
              <a href={phoneHref} className="text-muted transition-colors hover:text-text">
                {company.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${company.email}`} className="text-muted transition-colors hover:text-text">
                {company.email}
              </a>
            </li>
          </ul>
        </section>

        {/* Quick links and Back to top */}
        <section aria-labelledby="footer-quick-links">
          <h2 id="footer-quick-links" className="text-xs font-semibold uppercase tracking-widest text-amber">
            Quick links
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-muted transition-colors hover:text-text">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={scrollToTop}
            className="mt-4 inline-flex items-center gap-1.5 rounded border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-line-strong hover:text-text"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to top
          </button>
        </section>
      </div>

      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-faint sm:px-6">
          &copy; {currentYear} {company.name}. All rights reserved. Poster artwork and film data courtesy of
          TMDB.
        </p>
      </div>
    </footer>
  );
}
