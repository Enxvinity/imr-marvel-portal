/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file reads the two public Supabase settings that every
 * client in the application needs. Its inputs are the NEXT_PUBLIC_SUPABASE_URL
 * and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables, which Next.js
 * inlines into both server and browser bundles at build time. It processes them
 * by checking that each value is present and throwing a clear, actionable error
 * when one is missing instead of failing later with a vague network error. The
 * output is a frozen object holding the URL and publishable key for the browser,
 * server, and middleware Supabase clients.
 */

// Direct property access is required so Next.js can inline the values.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function getSupabaseEnv(): { url: string; publishableKey: string } {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local or in the Vercel project settings.",
    );
  }
  return Object.freeze({ url: supabaseUrl, publishableKey: supabasePublishableKey });
}
