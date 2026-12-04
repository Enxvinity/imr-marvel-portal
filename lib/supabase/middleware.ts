/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file refreshes the Supabase auth session for every request
 * that passes through the Next.js middleware. Its input is the incoming
 * NextRequest, including any auth cookies the browser sent. It processes the
 * request by creating a Supabase server client bound to those cookies and
 * calling getClaims, which validates the access token and rotates it when it is
 * close to expiring, or by passing it through untouched when the Supabase
 * settings are missing. The output is a NextResponse that carries any refreshed
 * cookies and no-cache headers back to the browser, so server components always
 * see a valid session.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv, hasSupabaseEnv } from "./env";

export async function refreshSupabaseSession(request: NextRequest): Promise<NextResponse> {
  // Nothing to refresh without Supabase settings; let the page explain the problem.
  if (!hasSupabaseEnv()) return NextResponse.next({ request });

  const { url, publishableKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        // Mirror refreshed cookies onto the request (for downstream rendering)
        // and onto the response (for the browser).
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(cacheHeaders ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not put code between client creation and getClaims: it must run first
  // so that an expired token is refreshed before any page reads the session.
  await supabase.auth.getClaims();

  return response;
}
