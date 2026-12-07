const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export const fmt = (n: number): string => compact.format(n);
export const pct = (n: number): string => `${n.toFixed(1)}%`;

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric" });

export const longDate = (iso: string): string =>
  new Date(iso).toLocaleString("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
