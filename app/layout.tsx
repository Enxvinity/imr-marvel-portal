/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This is the root layout that wraps every page of the IMR web
 * application. Its inputs are the child page being rendered and the current
 * visitor, which it looks up on the server through getSessionUser. It processes
 * those inputs by loading the brand fonts, applying the global cinema styles,
 * and placing the shared Navbar above and Footer below the page content. The
 * output is the full HTML document shell, with the signed-in user and the sign
 * out server action passed to the Navbar as typed props.
 */

import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { signOut } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";
import { IMR_COMPANY } from "@/lib/company";
import "./globals.css";

// ---------------------------------------------------------------------------
// Fonts: a clean sans for interface text and a serif for film titles
// ---------------------------------------------------------------------------
const interFont = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const frauncesFont = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: `${IMR_COMPANY.shortName} | ${IMR_COMPANY.name}`,
    template: `%s | ${IMR_COMPANY.shortName}`,
  },
  description: "Browse, search, and manage the Internet Movies Rental Company Marvel catalog.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d10",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const sessionUser = await getSessionUser();

  return (
    <html lang="en" className={`${interFont.variable} ${frauncesFont.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Navbar user={sessionUser} signOutAction={signOut} />
        <main className="flex-1">{children}</main>
        <Footer company={IMR_COMPANY} currentYear={new Date().getFullYear()} />
      </body>
    </html>
  );
}
