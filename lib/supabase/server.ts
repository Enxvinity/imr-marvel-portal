/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file creates the request scoped Supabase client used by
 * server components and server actions. Its inputs are the public project
 * settings and the incoming request cookies that Next.js exposes through the
 * cookies() API. It processes those inputs with createServerClient so that every
 * query runs as the signed-in user, which means Row Level Security policies are
 * enforced exactly as they would be for a direct API call. The output is a fresh
 * SupabaseClient per request that can read and, inside server actions, refresh
 * the auth cookies.
 */

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

export async function createSupabaseServerClient() {
  const { url, publishableKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        // Server components cannot write cookies. That is safe to ignore here
        // because middleware.ts refreshes the session on every request.
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a server component render; middleware handles refresh.
        }
      },
    },
  });
}
