/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file creates the Supabase client used inside browser
 * components. Its inputs are the public project URL and publishable key read by
 * getSupabaseEnv, plus the auth cookies already stored in the browser. It
 * processes those inputs through createBrowserClient from @supabase/ssr, which
 * keeps the session in cookies so the server can read the same session during
 * rendering. The output is a typed SupabaseClient instance that client
 * components can use for read only queries, since all writes go through server
 * actions that re-check the admin role.
 */

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createBrowserClient(url, publishableKey);
}
