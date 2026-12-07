"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { Logo } from "./ui";

/** Centered card layout shared by the login / register / change-password pages. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-white/10 bg-ink-soft p-6 md:p-8">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-white/60">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && (
          <p className="mt-6 text-center text-sm text-white/60">{footer}</p>
        )}
      </div>
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  ...props
}: {
  label: string;
  error?: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-white/80">
        {label}
      </label>
      <input
        id={id}
        className={`mt-1.5 w-full rounded-xl border bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
          error ? "border-brand-light/70" : "border-white/10"
        }`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-brand-light">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-white/40">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  busy,
  children,
}: {
  busy: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-xl bg-gradient-to-br from-brand to-brand-light px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light disabled:opacity-50"
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-brand-light/40 bg-brand/10 px-3.5 py-2.5 text-sm text-white"
    >
      {message}
    </div>
  );
}

export function FormNotice({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white/80">
      {message}
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-brand-light underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light"
    >
      {children}
    </Link>
  );
}

/**
 * Turn an ApiError into a human message, using `error.code` (never the raw
 * message) so copy stays under our control. Field-level `validation_error`s are
 * handled separately via {@link ApiError.fieldErrors}.
 */
export function messageForError(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return "Something went wrong. Please try again.";
  }
  const map: Record<string, string> = {
    // auth
    invalid_credentials: "The email or password is incorrect.",
    email_in_use: "An account with this email already exists.",
    password_too_common: "That password is too common or easy to guess. Try a longer passphrase.",
    password_unchanged: "Your new password must be different from your current one.",
    incorrect_current_password: "Your current password is incorrect.",
    password_changed: "Your password was changed elsewhere. Please sign in again.",
    registration_disabled: "New accounts can't be created right now.",
    not_authenticated: "Your session has ended. Please sign in again.",
    password_change_required: "Please change your temporary password to continue.",
    // connections
    duplicate_connection: "You've already added this profile.",
    invalid_profile_input: "Provide either a platform and username, or a profile link.",
    invalid_username: "That isn't a valid username for the platform.",
    unsupported_profile_link:
      "Use an HTTPS link to a YouTube channel or Instagram profile.",
    platform_mismatch: "The profile link doesn't match the selected platform.",
    connection_not_found: "That profile could not be found.",
    invalid_cursor: "This page link has expired. Please reload.",
    // sync & posts
    sync_in_progress: "This profile is already being refreshed.",
    idempotency_key_reused: "That refresh key was already used. Please try again.",
    collection_disabled: "Refreshing profiles isn't available right now.",
    collection_budget_reached:
      "Refreshing is unavailable — the shared limit has been reached.",
    sync_job_not_found: "That refresh job could not be found.",
    post_not_found: "That post could not be found.",
    // generic
    rate_limited: err.retryAfter
      ? `Too many attempts. Try again in ${err.retryAfter} seconds.`
      : "Too many attempts. Please try again later.",
    content_too_large: "That request was too large.",
    service_unavailable: "The service is temporarily unavailable. Please try again shortly.",
    service_busy: "The service is busy. Please try again shortly.",
    network_error: err.message,
    internal_error: "An unexpected error occurred. Please try again.",
  };
  return map[err.code] ?? err.message ?? "Something went wrong.";
}
