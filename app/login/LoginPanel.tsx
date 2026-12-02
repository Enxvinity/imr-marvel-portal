/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This client component renders the interactive sign in and sign
 * up form on the login page. Its inputs are the email and password the visitor
 * types, the tab they choose, and clicks on the one-click demo account buttons.
 * It processes those inputs with React's useActionState and useTransition hooks,
 * which submit to the signInWithPassword, signUpWithPassword, and signInAsDemo
 * server actions while tracking pending state. The output is a card with mode
 * tabs, labelled fields with inline errors, a submit button, and two demo
 * buttons, and a successful action redirects the browser to the catalog.
 */

"use client";

import { useActionState, useState, useTransition } from "react";
import { signInAsDemo, signInWithPassword, signUpWithPassword, type AuthFormState } from "@/app/actions/auth";

type PanelMode = "sign-in" | "sign-up";

const INITIAL_STATE: AuthFormState = { status: "idle", message: "" };

const inputClassName =
  "w-full rounded border border-line bg-ink px-3 py-2 text-sm text-text placeholder:text-faint outline-none transition-colors hover:border-line-strong focus:border-amber";

export default function LoginPanel() {
  const [panelMode, setPanelMode] = useState<PanelMode>("sign-in");
  const [signInState, signInAction, isSigningIn] = useActionState(signInWithPassword, INITIAL_STATE);
  const [signUpState, signUpAction, isSigningUp] = useActionState(signUpWithPassword, INITIAL_STATE);
  const [demoState, setDemoState] = useState<AuthFormState>(INITIAL_STATE);
  const [isDemoPending, startDemo] = useTransition();
  const [pendingDemoRole, setPendingDemoRole] = useState<"admin" | "user" | null>(null);

  const activeState = panelMode === "sign-in" ? signInState : signUpState;
  const isFormPending = isSigningIn || isSigningUp;
  const isBusy = isFormPending || isDemoPending;

  function handleDemoLogin(role: "admin" | "user") {
    setPendingDemoRole(role);
    setDemoState(INITIAL_STATE);
    startDemo(async () => {
      // On success the action redirects, so only failures return here.
      const result = await signInAsDemo(role);
      setDemoState(result);
      setPendingDemoRole(null);
    });
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-5 sm:p-6" aria-label="Account access">
      {/* Mode tabs */}
      <div className="mb-5 grid grid-cols-2 rounded border border-line p-0.5 text-sm" role="tablist">
        {(["sign-in", "sign-up"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={panelMode === mode}
            onClick={() => setPanelMode(mode)}
            className={`rounded-sm py-1.5 font-semibold transition-colors ${
              panelMode === mode ? "bg-surface-raised text-text" : "text-muted hover:text-text"
            }`}
          >
            {mode === "sign-in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      {/* Email and password form */}
      <form key={panelMode} action={panelMode === "sign-in" ? signInAction : signUpAction} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-muted">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={inputClassName}
            placeholder="you@example.com"
            aria-invalid={Boolean(activeState.fieldErrors?.email)}
          />
          {activeState.fieldErrors?.email && (
            <p className="mt-1 text-xs text-crimson" role="alert">
              {activeState.fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1 block text-xs font-semibold text-muted">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete={panelMode === "sign-in" ? "current-password" : "new-password"}
            required
            minLength={8}
            className={inputClassName}
            placeholder="At least 8 characters"
            aria-invalid={Boolean(activeState.fieldErrors?.password)}
          />
          {activeState.fieldErrors?.password && (
            <p className="mt-1 text-xs text-crimson" role="alert">
              {activeState.fieldErrors.password}
            </p>
          )}
        </div>

        {activeState.message && (
          <p
            role="status"
            className={`rounded border px-3 py-2 text-sm ${
              activeState.status === "success"
                ? "border-success/40 bg-success/10 text-text"
                : "border-crimson/40 bg-crimson-soft text-text"
            }`}
          >
            {activeState.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isBusy}
          className="w-full rounded bg-amber py-2.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isFormPending ? "Please wait..." : panelMode === "sign-in" ? "Sign in" : "Create account"}
        </button>
        {panelMode === "sign-up" && (
          <p className="text-xs text-faint">New accounts are created as members with read only access.</p>
        )}
      </form>

      {/* One-click demo accounts */}
      <div className="mt-6 border-t border-line pt-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-faint">Demo accounts for grading</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDemoLogin("admin")}
            disabled={isBusy}
            className="rounded border border-amber/50 bg-amber-soft px-3 py-2 text-left text-sm transition-colors hover:border-amber disabled:opacity-60"
          >
            <span className="block font-semibold text-amber">
              {pendingDemoRole === "admin" ? "Signing in..." : "Admin demo"}
            </span>
            <span className="block text-xs text-muted">admin@imr.ca</span>
          </button>
          <button
            type="button"
            onClick={() => handleDemoLogin("user")}
            disabled={isBusy}
            className="rounded border border-line-strong px-3 py-2 text-left text-sm transition-colors hover:border-muted disabled:opacity-60"
          >
            <span className="block font-semibold text-text">
              {pendingDemoRole === "user" ? "Signing in..." : "Member demo"}
            </span>
            <span className="block text-xs text-muted">user@imr.ca</span>
          </button>
        </div>
        {demoState.status === "error" && (
          <p role="alert" className="mt-3 text-sm text-crimson">
            {demoState.message}
          </p>
        )}
      </div>
    </section>
  );
}
