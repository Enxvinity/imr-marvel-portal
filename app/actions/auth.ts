/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file defines the server actions behind the login page and
 * the navbar sign out button. Their inputs are the email and password fields
 * from the login form, or the name of a demo role when the instructor clicks a
 * one-click demo button. The actions process those inputs by validating them
 * with Zod, calling Supabase Auth to sign in, sign up, or sign out, and setting
 * the session cookies on the response. The output is either a redirect to the
 * movie catalog on success or an AuthFormState holding a readable error message
 * that the login form shows without a page crash.
 */

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthFormState {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: { email?: string; password?: string };
}

// ---------------------------------------------------------------------------
// Credential validation
// ---------------------------------------------------------------------------
const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Enter a valid email address." })),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

function readCredentials(formData: FormData) {
  const parsed = credentialsSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (parsed.success) return { ok: true as const, data: parsed.data };

  const fieldErrors: AuthFormState["fieldErrors"] = {};
  for (const issue of parsed.error.issues) {
    const fieldName = issue.path[0];
    if ((fieldName === "email" || fieldName === "password") && !fieldErrors[fieldName]) {
      fieldErrors[fieldName] = issue.message;
    }
  }
  return { ok: false as const, fieldErrors };
}

// ---------------------------------------------------------------------------
// Email and password sign in
// ---------------------------------------------------------------------------
export async function signInWithPassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const credentials = readCredentials(formData);
  if (!credentials.ok) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: credentials.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(credentials.data);
  if (error) return { status: "error", message: "That email and password combination was not recognised." };

  revalidatePath("/", "layout");
  redirect("/");
}

// ---------------------------------------------------------------------------
// Sign up (new accounts always start with the "user" role)
// ---------------------------------------------------------------------------
export async function signUpWithPassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const credentials = readCredentials(formData);
  if (!credentials.ok) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: credentials.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp(credentials.data);
  if (error) return { status: "error", message: error.message };

  // With "Confirm email" off, Supabase returns a live session immediately.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }
  return { status: "success", message: "Account created. Check your inbox to confirm, then sign in." };
}

// ---------------------------------------------------------------------------
// One-click demo accounts for grading
// ---------------------------------------------------------------------------
const DEMO_CREDENTIALS = {
  admin: { email: "admin@imr.ca", password: "Admin1234!" },
  user: { email: "user@imr.ca", password: "User1234!" },
} as const;

export async function signInAsDemo(role: "admin" | "user"): Promise<AuthFormState> {
  if (role !== "admin" && role !== "user") return { status: "error", message: "Unknown demo account." };
  const demoAccount = DEMO_CREDENTIALS[role];

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(demoAccount);
  if (error) {
    return { status: "error", message: "The demo account is unavailable. Run npm run seed to recreate it." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

// ---------------------------------------------------------------------------
// Sign out
// ---------------------------------------------------------------------------
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
