"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

/**
 * Gate a client page behind a session. The token is rehydrated from
 * sessionStorage on load, so we wait for `hydrated` before deciding there's no
 * session — otherwise a reload would bounce to sign-in before rehydration runs.
 * Users on a temporary password are sent to change it first.
 *
 * Returns `ready` once there's a confirmed, fully-usable session.
 */
export function useAuthGuard() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const clear = useAuthStore((s) => s.clear);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  useEffect(() => {
    if (!hydrated) return; // wait for sessionStorage rehydration
    if (!token) {
      router.replace("/login");
      return;
    }
    if (!user) {
      refreshUser().catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          clear();
          router.replace("/login?notice=session_ended");
        }
      });
    }
  }, [hydrated, token, user, router, clear, refreshUser]);

  useEffect(() => {
    if (user?.must_change_password) router.replace("/change-password");
  }, [user, router]);

  const ready = !!token && !!user && !user.must_change_password;
  return { ready, token, user };
}

/**
 * Handle an API error from a guarded page: if the session has ended, clear it
 * and redirect to sign-in. Returns true if it handled (redirected), so callers
 * can stop. Otherwise the caller should show the error.
 */
export function handleSessionError(
  err: unknown,
  clear: () => void,
  redirect: (href: string) => void,
): boolean {
  if (err instanceof ApiError && err.status === 401) {
    clear();
    redirect("/login?notice=session_ended");
    return true;
  }
  return false;
}
