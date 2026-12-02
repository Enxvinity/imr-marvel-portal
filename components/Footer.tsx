/*
 * Author: [Teammate Name: Micah Grace Ramos or Millie Julianne Padua]
 * Student ID: [Student ID]
 * Date: December 2026
 * Description: This component renders the site footer with the Internet Movies
 * Rental Company details on every page. Its inputs are a typed CompanyInfo prop
 * holding the name, tagline, address, phone, email, and hours, plus the current
 * year for the copyright line. It processes those props into three columns for
 * the brand summary, the visit address, and the contact links, turning the
 * phone and email into tel: and mailto: links so they work on phones. The output
 * is a semantic footer element with an address block and a copyright notice.
 */

import type { CompanyInfo } from "@/lib/company";

export interface FooterProps {
  company: CompanyInfo;
  currentYear: number;
}

export default function Footer({ company, currentYear }: FooterProps) {
  const phoneHref = `tel:${company.phone.replace(/[^\d+]/g, "")}`;

  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:grid-cols-3 sm:px-6">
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
