"use client";

import { memo } from "react";
import { fmt } from "@/lib/format";
import type { Trend } from "@/lib/types";
import { Card, PlatformBadge, Tag } from "./ui";

const TrendCard = memo(function TrendCard({
  trend,
  rank,
}: {
  trend: Trend;
  rank: number;
}) {
  const rising = trend.momentum >= 100;
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-sm font-medium">
            {rank}
          </span>
          <div>
            <h3 className="text-base font-medium">{trend.topic}</h3>
            <p className="mt-1 text-sm leading-relaxed text-white/70">
              {trend.summary}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-medium text-brand-light">+{trend.momentum}%</p>
          <p className="text-xs text-white/50">{rising ? "Rising fast" : "Growing"}</p>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-brand-light"
          style={{ width: `${Math.min(100, trend.momentum / 1.8)}%` }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {trend.platforms.map((p) => (
          <PlatformBadge key={p} platform={p} />
        ))}
        {trend.hashtags.map((h) => (
          <Tag key={h}>{h}</Tag>
        ))}
        <span className="ml-auto text-xs text-white/50">
          {fmt(trend.totalViews)} views
        </span>
      </div>
    </Card>
  );
});

function TrendsPanel({ trends }: { trends: Trend[] }) {
  return (
    <div className="space-y-4">
      {trends.map((t, i) => (
        <TrendCard key={t.id} trend={t} rank={i + 1} />
      ))}
    </div>
  );
}

export default memo(TrendsPanel);
