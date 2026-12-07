"use client";

import { memo } from "react";
import { fmt, pct } from "@/lib/format";
import type { Report } from "@/lib/types";
import { Card, PlatformBadge } from "./ui";

function OverviewPanel({ report }: { report: Report }) {
  const maxViews = Math.max(...report.trends.map((t) => t.totalViews), 1);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-sm font-medium uppercase tracking-wider text-brand-light">
          AI summary
        </h3>
        <p className="mt-3 text-base leading-relaxed text-white/90">
          {report.summary}
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {report.stats.map((s) => (
          <Card key={s.platform} className="p-5">
            <PlatformBadge platform={s.platform} />
            <dl className="mt-4 grid grid-cols-2 gap-y-3 text-sm">
              <div>
                <dt className="text-white/50">Followers</dt>
                <dd className="text-lg font-medium">{fmt(s.followers)}</dd>
              </div>
              <div>
                <dt className="text-white/50">Avg views</dt>
                <dd className="text-lg font-medium">{fmt(s.avgViews)}</dd>
              </div>
              <div>
                <dt className="text-white/50">Engagement</dt>
                <dd className="text-lg font-medium">{pct(s.avgEngagement)}</dd>
              </div>
              <div>
                <dt className="text-white/50">Posts / week</dt>
                <dd className="text-lg font-medium">{s.postsPerWeek}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h3 className="text-base font-medium">Reach by topic</h3>
        <ul className="mt-4 space-y-3">
          {report.trends.map((t) => (
            <li key={t.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{t.topic}</span>
                <span className="text-white/60">{fmt(t.totalViews)} views</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-brand-light"
                  style={{ width: `${(t.totalViews / maxViews) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default memo(OverviewPanel);
