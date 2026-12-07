"use client";

import { lazy, memo, Suspense, useMemo } from "react";
import { fmt, longDate, pct } from "@/lib/format";
import type { Report } from "@/lib/types";
import { useResearchStore, type Tab } from "@/store/research";
import OverviewPanel from "./OverviewPanel";
import { Card, PanelSkeleton, PlatformBadge, Tag } from "./ui";

// Heavier tabs load on demand.
const ContentTable = lazy(() => import("./ContentTable"));
const TrendsPanel = lazy(() => import("./TrendsPanel"));
const IdeasPanel = lazy(() => import("./IdeasPanel"));
const ImprovementsPanel = lazy(() => import("./ImprovementsPanel"));

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "content", label: "Top content" },
  { id: "trends", label: "Trends" },
  { id: "ideas", label: "Ideas" },
  { id: "improve", label: "Improve" },
];

const Kpi = memo(function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-white/50">{label}</p>
      <p className="mt-1 text-2xl font-medium">{value}</p>
    </Card>
  );
});

function ReportView({ report }: { report: Report }) {
  const tab = useResearchStore((s) => s.tab);
  const setTab = useResearchStore((s) => s.setTab);

  const kpis = useMemo(() => {
    const totalViews = report.posts.reduce((s, p) => s + p.views, 0);
    const avgEng =
      report.posts.reduce((s, p) => s + p.engagementRate, 0) / report.posts.length;
    const formatCount = new Map<string, number>();
    for (const p of report.posts.slice(0, 10)) {
      formatCount.set(p.format, (formatCount.get(p.format) ?? 0) + 1);
    }
    const topFormat = [...formatCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
    return [
      { label: "Posts analysed", value: String(report.posts.length) },
      { label: "Total views", value: fmt(totalViews) },
      { label: "Avg engagement", value: pct(avgEng) },
      { label: "Top format", value: topFormat },
    ];
  }, [report.posts]);

  return (
    <div className="animate-fade-up space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight md:text-3xl">
            {report.competitor}
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Generated {longDate(report.generatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {report.platforms.map((p) => (
            <PlatformBadge key={p} platform={p} />
          ))}
          {report.cached && <Tag>Cached</Tag>}
          {report.source === "mock" && <Tag>Demo data</Tag>}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {kpis.map((k) => (
          <Kpi key={k.label} label={k.label} value={k.value} />
        ))}
      </div>

      <div
        role="tablist"
        aria-label="Report sections"
        className="flex gap-1 overflow-x-auto border-b border-white/10"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls="tab-panel"
            onClick={() => setTab(t.id)}
            className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${
              tab === t.id
                ? "border-brand-light text-white"
                : "border-transparent text-white/50 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "overview" && <OverviewPanel report={report} />}
        <Suspense fallback={<PanelSkeleton />}>
          {tab === "content" && <ContentTable posts={report.posts} />}
          {tab === "trends" && <TrendsPanel trends={report.trends} />}
          {tab === "ideas" && <IdeasPanel ideas={report.ideas} />}
          {tab === "improve" && <ImprovementsPanel items={report.improvements} />}
        </Suspense>
      </section>
    </div>
  );
}

export default memo(ReportView);
