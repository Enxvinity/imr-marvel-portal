/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This is the server rendered login page served at /login. Its
 * input is the visitor's current session, which it reads through getSessionUser
 * before anything is rendered. It processes that input by sending visitors who
 * are already signed in straight back to the catalog, since they have no reason
 * to see the form again. For everyone else it renders the page heading and an
 * explanation of the two roles. The output is the page shell that hosts the
 * interactive LoginPanel client component.
 */

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginPanel from "@/app/login/LoginPanel";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const sessionUser = await getSessionUser();
  if (sessionUser) redirect("/");

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_minmax(0,26rem)]">
      {/* Role explanation */}
      <section className="md:pt-6">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-amber">Members area</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-text">Sign in to IMR</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          Anyone can browse the catalog. Signing in tells us who you are, and your role decides what you can do.
        </p>
        <dl className="mt-6 space-y-4 text-sm">
          <div className="border-l-2 border-amber pl-3">
            <dt className="font-semibold text-text">Administrator</dt>
            <dd className="text-muted">Adds, edits, and deletes movies, and can restore the default catalog.</dd>
          </div>
          <div className="border-l-2 border-line-strong pl-3">
            <dt className="font-semibold text-text">Member</dt>
            <dd className="text-muted">Browses, searches, and views full movie details. Read only.</dd>
          </div>
        </dl>
      </section>

      <LoginPanel />
    </div>
  );
}
