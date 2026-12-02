/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This is the Next.js middleware entry point that runs before every
 * page request in the IMR application. Its input is each incoming NextRequest
 * whose path matches the config.matcher pattern below. It processes the request
 * by delegating to refreshSupabaseSession, which keeps the Supabase auth cookies
 * valid and rotated. Static assets and image files are excluded by the matcher so
 * they are served without the extra work. The output is the NextResponse with
 * any refreshed session cookies attached.
 */

import type { NextRequest } from "next/server";
import { refreshSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return refreshSupabaseSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
