"use client";

import type {
  ComparisonEntryResponse,
  ComparisonMetricResponse,
  MeasureResponse,
  Platform,
  ProfileComparisonResponse,
  TimeSlotResponse,
} from "@/lib/api";
import {
  comparisonMetricLabel,
  formatDiffPercent,
  formatLabel,
  formatMeasureValue,
  LABEL_STYLE,
  LABEL_TEXT,
  slotLabel,
  sortSlots,
} from "@/lib/comparisons";
import { fmt, shortDate } from "@/lib/format";
import { RelationshipBadge, SampleDataBadge } from "@/components/connections";

// ---- controls ----

const WINDOWS = [7, 30, 90];

export function ComparisonControls({
  platform,
  windowDays,
  onPlatform,
  onWindow,
  busy,
}: {
  platform: Platform;
  windowDays: number;
  onPlatform: (p: Platform) => void;
  onWindow: (d: number) => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div>
        <span className="mb-1 block text-xs font-medium text-white/50">Platform</span>
        <div className="inline-flex rounded-lg border border-white/10 bg-black p-0.5 text-sm">
          {(["youtube", "instagram"] as Platform[]).map((p) => (
            <button
              key={p}
              type="button"
              disabled={busy}
              aria-pressed={platform === p}
              onClick={() => onPlatform(p)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize transition disabled:opacity-50 ${
                platform === p ? "bg-brand text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1 block text-xs font-medium text-white/50">Window</span>
        <div className="inline-flex rounded-lg border border-white/10 bg-black p-0.5 text-sm">
          {WINDOWS.map((d) => (
            <button
              key={d}
              type="button"
              disabled={busy}
              aria-pressed={windowDays === d}
              onClick={() => onWindow(d)}
              className={`rounded-md px-3 py-1.5 font-medium transition disabled:opacity-50 ${
                windowDays === d ? "bg-brand text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- shared bits ----

function LowConfidence() {
  return (
    <span
      title="Based on a small sample"
      className="rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
    >
      low confidence
    </span>
  );
}

/** A single-hue magnitude bar. Value shown as a text token, not on the mark. */
function Bar({
  label,
  valueText,
  fraction,
}: {
  label: string;
  valueText: string;
  fraction: number; // 0..1 of the row's max
}) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-24 shrink-0 truncate text-white/60">{label}</span>
      <span className="h-1.5 flex-1 rounded-full bg-white/10">
        <span
          className="block h-1.5 rounded-full bg-brand-light"
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="w-14 shrink-0 text-right tabular-nums text-white/70">
        {valueText}
      </span>
    </div>
  );
}

function measureText(metric: string, m: MeasureResponse): string {
  return formatMeasureValue(metric, m.value) ?? "—";
}

// ---- headline: own vs competitor ----

export function ComparisonHeadline({ entries }: { entries: ComparisonEntryResponse[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-white/50">
        Not enough overlapping data to compare these groups yet.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {entries.map((e, i) => {
        const title = e.format
          ? `${comparisonMetricLabel(e.metric)} · ${formatLabel(e.format)}`
          : comparisonMetricLabel(e.metric);
        const diff = formatDiffPercent(e.difference_percent);
        return (
          <li
            key={`${e.metric}-${e.format ?? "all"}-${i}`}
            className="rounded-2xl border border-white/10 bg-ink-soft p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium">{title}</span>
              {e.label && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${LABEL_STYLE[e.label]}`}
                >
                  {LABEL_TEXT[e.label]}
                  {diff && e.label !== "similar" ? ` ${diff}` : ""}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-white/50">You</p>
                <p className="text-lg font-semibold tabular-nums">
                  {measureText(e.metric, e.own)}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/50">Competitors</p>
                <p className="text-lg font-semibold tabular-nums">
                  {measureText(e.metric, e.competitor)}
                </p>
              </div>
            </div>
            {e.low_confidence && (
              <div className="mt-2">
                <LowConfidence />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ---- per-profile breakdown ----

function SlotBars({ slots }: { slots: TimeSlotResponse[] }) {
  const ordered = sortSlots(slots);
  const max = Math.max(...ordered.map((s) => s.posts), 1);
  return (
    <div className="space-y-1.5">
      {ordered.map((s) => (
        <Bar
          key={s.slot}
          label={slotLabel(s.slot)}
          valueText={`${s.posts}`}
          fraction={s.posts / max}
        />
      ))}
    </div>
  );
}

function FormatMix({ mix }: { mix: Record<string, number> }) {
  const rows = Object.entries(mix)
    .filter(([, share]) => share > 0)
    .sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) return null;
  const max = Math.max(...rows.map(([, s]) => s), 0.0001);
  return (
    <div className="space-y-1.5">
      {rows.map(([format, share]) => (
        <Bar
          key={format}
          label={formatLabel(format)}
          valueText={`${Math.round(share * 100)}%`}
          fraction={share / max}
        />
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
        {title}
      </h4>
      {children}
    </div>
  );
}

function topPostDate(p: ProfileComparisonResponse["top_posts"][number]): string | null {
  if (p.published_at) return shortDate(p.published_at);
  if (p.published_on) return new Date(`${p.published_on}T00:00:00`).toLocaleDateString(
    "en",
    { month: "short", day: "numeric" },
  );
  return null;
}

export function ProfileBreakdownCard({ profile }: { profile: ProfileComparisonResponse }) {
  const growthText =
    profile.audience_growth_percent === null
      ? "—"
      : formatDiffPercent(profile.audience_growth_percent);
  // Overall (format-null) metrics for this profile.
  const overallMetrics: ComparisonMetricResponse[] = profile.metrics.filter(
    (m) => m.format === null,
  );

  return (
    <li className="rounded-2xl border border-white/10 bg-ink-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="truncate text-base font-medium">
          {profile.display_handle ?? "Profile"}
        </h3>
        <RelationshipBadge relationship={profile.relationship} />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div>
          <span className="text-white/50">Posts </span>
          <span className="font-medium tabular-nums">{profile.post_count}</span>
          {profile.undated_count > 0 && (
            <span className="ml-1 text-xs text-white/40">
              (+{profile.undated_count} undated, excluded)
            </span>
          )}
        </div>
        <div>
          <span className="text-white/50">Per week </span>
          <span className="font-medium tabular-nums">
            {profile.posts_per_week.toLocaleString("en", { maximumFractionDigits: 1 })}
          </span>
        </div>
        <div>
          <span className="text-white/50">Audience growth </span>
          <span className="font-medium tabular-nums">{growthText}</span>
          {profile.audience_growth?.low_confidence && (
            <span className="ml-1">
              <LowConfidence />
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {overallMetrics.length > 0 && (
          <Section title="Metrics (median)">
            <dl className="space-y-1 text-sm">
              {overallMetrics.map((m) => (
                <div key={m.metric} className="flex items-center justify-between gap-2">
                  <dt className="text-white/60">{comparisonMetricLabel(m.metric)}</dt>
                  <dd className="tabular-nums">
                    {m.unsupported ? (
                      <span className="text-xs text-white/40">not on this platform</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        {measureText(m.metric, m.measure)}
                        {m.measure.low_confidence && m.measure.value !== null && (
                          <LowConfidence />
                        )}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        {Object.keys(profile.format_mix).length > 0 && (
          <Section title="Format mix">
            <FormatMix mix={profile.format_mix} />
          </Section>
        )}

        {profile.posting_days.length > 0 && (
          <Section title="Posts by day">
            <SlotBars slots={profile.posting_days} />
          </Section>
        )}

        {profile.posting_hours.length > 0 && (
          <Section title="Posts by hour (UTC)">
            <SlotBars slots={profile.posting_hours} />
          </Section>
        )}

        {profile.hashtags.length > 0 && (
          <Section title="Top hashtags">
            <div className="flex flex-wrap gap-1.5">
              {profile.hashtags.slice(0, 10).map((h) => (
                <span
                  key={h.tag}
                  title={`${h.posts} post${h.posts === 1 ? "" : "s"}`}
                  className="rounded-full border border-white/10 bg-black px-2 py-0.5 text-xs text-white/70"
                >
                  {/* tag is untrusted — rendered as plain text */}#{h.tag}
                </span>
              ))}
            </div>
          </Section>
        )}

        {profile.top_posts.length > 0 && (
          <Section title="Top posts by views">
            <ul className="space-y-1 text-sm">
              {profile.top_posts.slice(0, 5).map((p) => {
                const d = topPostDate(p);
                return (
                  <li key={p.post_id} className="flex items-center justify-between gap-2">
                    <span className="capitalize text-white/60">
                      {p.media_type}
                      {d && <span className="text-white/30"> · {d}</span>}
                    </span>
                    <span className="tabular-nums">{fmt(p.views)} views</span>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}
      </div>
    </li>
  );
}
