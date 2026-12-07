import type { ComparisonLabel } from "@/lib/api";
import { fmt } from "@/lib/format";

const METRIC_LABELS: Record<string, string> = {
  median_views: "Median views",
  median_likes: "Median likes",
  median_comments: "Median comments",
  interaction_rate: "Interaction rate",
  views_per_1k_audience: "Views per 1k audience",
  engagements_per_1k_audience: "Engagements per 1k audience",
};

export function comparisonMetricLabel(metric: string): string {
  if (METRIC_LABELS[metric]) return METRIC_LABELS[metric];
  return metric.charAt(0).toUpperCase() + metric.slice(1).replace(/_/g, " ");
}

/**
 * Format a comparison measure value for its metric. Returns null for a null
 * value so callers can show "—" instead of a misleading zero.
 * - interaction_rate is a likes+comments/views ratio → shown as a percentage.
 * - *_per_1k_audience are per-1,000 rates → shown with one decimal.
 * - everything else is a count → compact (1.2K).
 */
export function formatMeasureValue(metric: string, value: number | null): string | null {
  if (value === null) return null;
  if (metric === "interaction_rate") return `${(value * 100).toFixed(2)}%`;
  if (metric.endsWith("_per_1k_audience")) {
    return value.toLocaleString("en", { maximumFractionDigits: 1 });
  }
  return fmt(value);
}

/** Signed percentage like "+23%" / "−15%", or null. */
export function formatDiffPercent(diff: number | null): string | null {
  if (diff === null) return null;
  const rounded = Math.round(diff);
  if (rounded > 0) return `+${rounded}%`;
  if (rounded < 0) return `−${Math.abs(rounded)}%`;
  return "0%";
}

// Semantic colours: ahead is positive, behind negative, similar neutral.
export const LABEL_STYLE: Record<ComparisonLabel, string> = {
  ahead: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  behind: "bg-rose-500/15 text-rose-300 border border-rose-500/30",
  similar: "bg-white/10 text-white/60 border border-white/15",
};

export const LABEL_TEXT: Record<ComparisonLabel, string> = {
  ahead: "Ahead",
  behind: "Behind",
  similar: "Similar",
};

const FORMAT_LABELS: Record<string, string> = {
  video: "Video",
  short: "Short",
  reel: "Reel",
  image: "Image",
  carousel: "Carousel",
  unknown: "Other",
};

export function formatLabel(format: string): string {
  return FORMAT_LABELS[format] ?? format.charAt(0).toUpperCase() + format.slice(1);
}

const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

/** "monday" → "Monday"; "18" → "18:00 UTC". */
export function slotLabel(slot: string): string {
  if (/^\d+$/.test(slot)) return `${slot.padStart(2, "0")}:00 UTC`;
  return slot.charAt(0).toUpperCase() + slot.slice(1);
}

/** Sort day slots Mon→Sun; hour slots numerically. */
export function sortSlots<T extends { slot: string }>(slots: T[]): T[] {
  return [...slots].sort((a, b) => {
    const da = DAY_ORDER.indexOf(a.slot.toLowerCase());
    const db = DAY_ORDER.indexOf(b.slot.toLowerCase());
    if (da !== -1 || db !== -1) return da - db;
    return Number(a.slot) - Number(b.slot);
  });
}
