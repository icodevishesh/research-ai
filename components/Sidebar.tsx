"use client";

import { memo, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, UserCircle, Users } from "lucide-react";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { shortDate } from "@/lib/format";
import type { HistoryItem } from "@/lib/types";
import { useResearchStore } from "@/store/research";
import UserMenu from "./UserMenu";
import { Logo } from "./ui";

const HistoryRow = memo(function HistoryRow({
  item,
  active,
  disabled,
  onOpen,
}: {
  item: HistoryItem;
  active: boolean;
  disabled: boolean;
  onOpen: (item: HistoryItem) => void;
}) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpen(item)}
        aria-current={active ? "true" : undefined}
        className={`w-full rounded-xl px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-50 ${
          active ? "bg-brand/25" : "hover:bg-white/5"
        }`}
      >
        <p className="truncate text-sm font-medium">{item.competitor}</p>
        <p className="mt-0.5 truncate text-xs text-white/50">
          {item.platforms.map((p) => PLATFORM_LABEL[p]).join(" · ")} ·{" "}
          {shortDate(item.generatedAt)}
        </p>
      </button>
    </li>
  );
});

function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const history = useResearchStore((s) => s.history);
  const activeKey = useResearchStore((s) =>
    s.report ? `${s.report.competitor.toLowerCase()}|${[...s.report.platforms].sort().join(",")}` : "",
  );
  const busy = useResearchStore((s) => s.status === "running");
  const savedCount = useResearchStore((s) => s.savedIdeas.length);
  const reset = useResearchStore((s) => s.reset);
  const run = useResearchStore((s) => s.run);

  // The Sidebar is shared across pages, so research actions also route home.
  const open = useCallback(
    (item: HistoryItem) => {
      void run(item.competitor, item.platforms);
      if (pathname !== "/") router.push("/");
    },
    [run, pathname, router],
  );

  const newResearch = useCallback(() => {
    reset();
    if (pathname !== "/") router.push("/");
  }, [reset, pathname, router]);

  return (
    <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-white/10 bg-ink p-4 lg:flex">
      <Logo />

      <button
        type="button"
        onClick={newResearch}
        disabled={busy}
        className="mt-6 w-full rounded-xl border border-white/10 bg-ink-soft px-4 py-2.5 text-left text-sm font-medium transition hover:border-brand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-50"
      >
        + New research
      </button>

      <Link
        href="/my-profiles"
        aria-current={pathname.startsWith("/my-profiles") ? "page" : undefined}
        className={`mt-2 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${
          pathname.startsWith("/my-profiles")
            ? "border-brand-light bg-brand/20"
            : "border-white/10 bg-ink-soft hover:border-brand-light"
        }`}
      >
        <UserCircle className="h-4 w-4" /> My profiles
      </Link>

      <Link
        href="/connections"
        aria-current={pathname.startsWith("/connections") ? "page" : undefined}
        className={`mt-2 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${
          pathname.startsWith("/connections")
            ? "border-brand-light bg-brand/20"
            : "border-white/10 bg-ink-soft hover:border-brand-light"
        }`}
      >
        <Users className="h-4 w-4" /> Competitors
      </Link>

      <Link
        href="/comparisons"
        aria-current={pathname.startsWith("/comparisons") ? "page" : undefined}
        className={`mt-2 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${
          pathname.startsWith("/comparisons")
            ? "border-brand-light bg-brand/20"
            : "border-white/10 bg-ink-soft hover:border-brand-light"
        }`}
      >
        <BarChart3 className="h-4 w-4" /> Compare
      </Link>

      {/* <div className="mt-8 flex items-center justify-between px-3">
        <h2 className="text-xs font-medium uppercase tracking-wider text-white/50">
          Tracked competitors
        </h2>
        <span className="text-xs text-white/50">{history.length}</span>
      </div>
        */}
        
      <ul className="mt-2 flex-1 space-y-1 overflow-y-auto">
        {history.length === 0 ? (
          <li className="px-3 py-2 text-sm text-white/50">
            Competitors you research will appear here.
          </li>
        ) : (
          history.map((h) => (
            <HistoryRow
              key={h.key}
              item={h}
              active={h.key === activeKey}
              disabled={busy}
              onOpen={open}
            />
          ))
        )}
      </ul> 

      <div className="space-y-3">
        {/* <div className="rounded-xl border border-white/10 bg-ink-soft px-4 py-3">
          <p className="text-xs text-white/50">Saved ideas</p>
          <p className="mt-0.5 text-2xl font-medium text-brand-light">{savedCount}</p>
        </div> */}
        <UserMenu />
      </div>
    </aside>
  );
}

export default memo(Sidebar);
