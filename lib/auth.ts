/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file centralizes how the server learns who is signed in and
 * what role they hold. Its input is the request scoped Supabase client, which
 * carries the auth cookies of the current visitor. It processes that input by
 * asking Supabase Auth to verify the user and then reading the matching row in
 * public.profiles, which RLS only exposes to its owner. The outputs are
 * getSessionUser, which returns a SessionUser or null for guests (and when
 * Supabase is not configured), and
 * requireAdmin, which returns the admin user or an error message that server
 * actions pass straight back to the form.
 */

import { cache } from "react";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionUser, UserRole } from "@/types/movie";

// ---------------------------------------------------------------------------
// Current user lookup
// ---------------------------------------------------------------------------
// cache() dedupes the lookup when the layout and page both ask in one request.
export const getSessionUser = cache(async function getSessionUser(): Promise<SessionUser | null> {
  // Without Supabase settings nobody can be signed in, so render as a guest
  // instead of crashing the page (or the build of the 404 page).
  if (!hasSupabaseEnv()) return null;

  const supabase = await createSupabaseServerClient();

  // getUser verifies the token with Supabase Auth instead of trusting the cookie.
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  const role: UserRole = profile?.role === "admin" ? "admin" : "user";
  return { id: userData.user.id, email: userData.user.email ?? "", role };
});

// ---------------------------------------------------------------------------
// Admin guard for server actions
// ---------------------------------------------------------------------------
export type AdminCheck = { ok: true; user: SessionUser } | { ok: false; message: string };

export async function requireAdmin(): Promise<AdminCheck> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { ok: false, message: "Please sign in as an administrator to change the catalog." };
  }
  if (sessionUser.role !== "admin") {
    return { ok: false, message: "Only administrators can add, edit, or delete movies." };
  }
  return { ok: true, user: sessionUser };
}
