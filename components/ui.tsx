import { memo, type ReactNode } from "react";
import { PLATFORM_DOT, PLATFORM_LABEL } from "@/lib/platforms";
import type { Platform } from "@/lib/types";
import { BotMessageSquare } from "lucide-react";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-ink-soft ${className}`}>
      {children}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-white/5 ${className}`} />;
}

export function PanelSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

export const PlatformBadge = memo(function PlatformBadge({
  platform,
}: {
  platform: Platform;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black px-2.5 py-1 text-xs font-medium text-white/80">
      <span className={`h-2 w-2 rounded-full ${PLATFORM_DOT[platform]}`} />
      {PLATFORM_LABEL[platform]}
    </span>
  );
});

export const Tag = memo(function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-brand/20 px-2.5 py-1 text-xs font-medium text-brand-light">
      {children}
    </span>
  );
});

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-brand-light text-sm font-bold">
        <BotMessageSquare />
      </div>
      <span className="text-base font-medium tracking-tight">Research AI</span>
    </div>
  );
}
