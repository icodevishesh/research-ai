"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronUp, KeyRound, LogOut, MonitorSmartphone } from "lucide-react";
import { useAuthStore } from "@/store/auth";

/** Account panel for the dashboard: shows the signed-in user and sign-out actions. */
export default function UserMenu() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const logoutAll = useAuthStore((s) => s.logoutAll);

  const [busy, setBusy] = useState<null | "one" | "all">(null);
  const [showMenu, setShowMenu] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;

    function handlePointerDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setShowMenu(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showMenu]);

  async function run(which: "one" | "all") {
    if (busy) return;
    setBusy(which);
    try {
      await (which === "one" ? logout() : logoutAll());
    } finally {
      router.replace("/login?notice=signed_out");
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {showMenu && (
        <div
          role="dialog"
          aria-label="Account menu"
          className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-xl border border-white/10 bg-ink-soft p-2 shadow-2xl"
        >
          <div className="space-y-1">
            <Link
              href="/change-password"
              onClick={() => setShowMenu(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-white/80 transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light"
            >
              <KeyRound className="h-4 w-4" />
              Change password
            </Link>
            <button
              type="button"
              onClick={() => run("one")}
              disabled={!!busy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-white/80 transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              {busy === "one" ? "Signing out…" : "Sign out"}
            </button>
            <button
              type="button"
              onClick={() => run("all")}
              disabled={!!busy}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-white/80 transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-50"
            >
              <MonitorSmartphone className="h-4 w-4" />
              {busy === "all" ? "Signing out…" : "Sign out everywhere"}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowMenu((prev) => !prev)}
        aria-expanded={showMenu}
        aria-haspopup="dialog"
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-ink-soft p-3 text-left transition hover:border-brand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light"
      >
        <div className="min-w-0">
          <p className="px-1 text-xs text-white/50">Signed in as</p>
          <p className="mt-0.5 truncate px-1 text-sm font-medium" title={user?.email}>
            {user?.email ?? "…"}
          </p>
        </div>
        <ChevronUp
          className={`h-4 w-4 shrink-0 text-white/50 transition-transform ${
            showMenu ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
