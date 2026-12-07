"use client";

import { useEffect } from "react";
import { useResearchStore } from "@/store/research";
import { useAuthStore } from "@/store/auth";
import { useAuthGuard } from "@/lib/useAuthGuard";
import Sidebar from "@/components/Sidebar";
import { Logo } from "@/components/ui";

// Shared shell for the signed-in app: the Sidebar plus the auth gate. Both the
// research dashboard and the profiles page render inside this, so connections
// live in the dashboard rather than as a standalone area.
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ready, user } = useAuthGuard();

  useEffect(() => {
    void useAuthStore.persist.rehydrate();
    void useResearchStore.persist.rehydrate();
  }, []);

  if (!ready || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Logo />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 p-4 lg:hidden">
          <Logo />
          <span className="truncate text-xs text-white/50">{user.email}</span>
        </div>
        {children}
      </main>
    </div>
  );
}
