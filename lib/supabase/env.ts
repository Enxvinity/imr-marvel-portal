/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file reads the two public Supabase settings that every
 * client in the application needs. Its inputs are the NEXT_PUBLIC_SUPABASE_URL
 * and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables, which Next.js
 * inlines into both server and browser bundles at build time. It processes them
 * by checking that each value is present and throwing a clear, actionable error
 * when one is missing instead of failing later with a vague network error. It
 * also offers a non-throwing check so pages can show a friendly message, and the
 * build can still finish, when a deployment has no Supabase settings yet. The
 * outputs are that boolean check, the shared error message, and a frozen object
 * holding the URL and publishable key for the browser, server, and middleware
 * Supabase clients.
 */

// Direct property access is required so Next.js can inline the values.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local or in the Vercel project settings.";

/** True when both public Supabase values are present. Never throws. */
export function hasSupabaseEnv(): boolean {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

export function getSupabaseEnv(): { url: string; publishableKey: string } {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(SUPABASE_NOT_CONFIGURED_MESSAGE);
  }
  return Object.freeze({ url: supabaseUrl, publishableKey: supabasePublishableKey });
}
