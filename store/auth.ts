"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { authApi, type UserResponse } from "@/lib/api";

// The session token is persisted to sessionStorage so a page reload keeps the
// user signed in. The API docs advise against web storage (an opaque token
// there is exposed to XSS), so we deliberately limit the blast radius:
//   - sessionStorage, not localStorage — cleared when the tab closes.
//   - only the token + expiry are stored; the user profile is refetched.
//   - a token already past `expires_at` is dropped on rehydration.
// The store is rehydrated manually (skipHydration) in the dashboard layout to
// avoid an SSR/client mismatch, mirroring the research store.

interface AuthState {
  token: string | null;
  user: UserResponse | null;
  expiresAt: string | null;
  /** True until we've had a chance to confirm there is no session on mount. */
  hydrated: boolean;

  isAuthenticated: () => boolean;
  markHydrated: () => void;

  /** Log in, store the session, and load the user. Returns the login result. */
  login: (email: string, password: string) => Promise<{ mustChangePassword: boolean }>;
  /** End the current session, then clear local state regardless of outcome. */
  logout: () => Promise<void>;
  /** End every session, then clear local state regardless of outcome. */
  logoutAll: () => Promise<void>;
  /** Refresh the cached user from /users/me. */
  refreshUser: () => Promise<void>;
  /** Drop all session state locally (no network call). */
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      expiresAt: null,
      hydrated: false,

      isAuthenticated: () => get().token !== null,
      markHydrated: () => set({ hydrated: true }),

      login: async (email, password) => {
        const res = await authApi.login(email, password);
        set({ token: res.access_token, expiresAt: res.expires_at });

        // Load the account so the dashboard can show it. If this fails we still
        // have a valid session; the dashboard will retry.
        try {
          const user = await authApi.me(res.access_token);
          set({ user });
        } catch {
          /* non-fatal */
        }

        return { mustChangePassword: res.must_change_password };
      },

      logout: async () => {
        const { token } = get();
        if (token) {
          try {
            await authApi.logout(token);
          } catch {
            /* session may already be gone — clear locally anyway */
          }
        }
        get().clear();
      },

      logoutAll: async () => {
        const { token } = get();
        if (token) {
          try {
            await authApi.logoutAll(token);
          } catch {
            /* clear locally anyway */
          }
        }
        get().clear();
      },

      refreshUser: async () => {
        const { token } = get();
        if (!token) return;
        const user = await authApi.me(token);
        set({ user });
      },

      clear: () => set({ token: null, user: null, expiresAt: null }),
    }),
    {
      name: "ci-auth",
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      // Never persist the user profile — it's refetched from /users/me.
      partialize: (s) => ({ token: s.token, expiresAt: s.expiresAt }),
      skipHydration: true, // rehydrated in the dashboard layout to avoid SSR mismatch
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Drop a token that has already expired so we don't flash a dead session.
        if (state.expiresAt && Date.parse(state.expiresAt) <= Date.now()) {
          state.clear();
        }
        state.markHydrated();
      },
    },
  ),
);
