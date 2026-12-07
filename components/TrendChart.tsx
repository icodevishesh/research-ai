"use client";

import { useId, useMemo, useRef, useState } from "react";
import { fmt, shortDate } from "@/lib/format";

export interface TrendPoint {
  /** Epoch milliseconds. */
  t: number;
  value: number;
}

// Fixed internal coordinate space; the SVG scales to its container via viewBox.
// Hover math maps pointer pixels back into this space using the element's rect.
const W = 640;
const H = 200;
const PAD = { top: 16, right: 18, bottom: 26, left: 48 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

/** Line color: brand-light reads clearly on the app's near-black surfaces. */
const LINE = "#C057FF";

function niceTicks(min: number, max: number, count: number): number[] {
  if (min === max) return [min];
  const span = max - min;
  const step = span / (count - 1);
  return Array.from({ length: count }, (_, i) => min + step * i);
}

/**
 * Single-series time-series line chart (change-over-time). Expects points sorted
 * ascending by `t`, with at least two entries. The baseline is the data minimum,
 * not zero — these are growth trends where relative change is the story, so a
 * padded data range keeps movement legible (a line chart, never a bar).
 */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  const gradId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const { line, area, ticks, sx, sy, xMin, xSpan } = useMemo(() => {
    const xMin = points[0].t;
    const xMax = points[points.length - 1].t;
    const xSpan = xMax - xMin || 1;

    const values = points.map((p) => p.value);
    let lo = Math.min(...values);
    let hi = Math.max(...values);
    if (lo === hi) {
      // Flat series: open a small band so the line sits mid-height.
      const pad = Math.abs(lo) * 0.1 || 1;
      lo -= pad;
      hi += pad;
    } else {
      const pad = (hi - lo) * 0.12;
      lo -= pad;
      hi += pad;
    }
    const ySpan = hi - lo || 1;

    const sx = (t: number) => PAD.left + ((t - xMin) / xSpan) * INNER_W;
    const sy = (v: number) => PAD.top + (1 - (v - lo) / ySpan) * INNER_H;

    const line = points.map((p) => `${sx(p.t)},${sy(p.value)}`).join(" ");
    const area =
      `M ${sx(points[0].t)},${PAD.top + INNER_H} ` +
      points.map((p) => `L ${sx(p.t)},${sy(p.value)}`).join(" ") +
      ` L ${sx(xMax)},${PAD.top + INNER_H} Z`;

    const ticks = niceTicks(lo, hi, 4).map((v) => ({ v, y: sy(v) }));
    return { line, area, ticks, sx, sy, xMin, xSpan };
  }, [points]);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    // Nearest point by x.
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(sx(points[i].t) - svgX);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    setHover(best);
  }

  const hp = hover !== null ? points[hover] : null;

  return (
    <div
      ref={wrapRef}
      className="relative"
      onPointerMove={onMove}
      onPointerLeave={() => setHover(null)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label="Metric trend over time"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={LINE} stopOpacity="0.28" />
            <stop offset="100%" stopColor={LINE} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* recessive y gridlines + labels */}
        <g className="text-white/40">
          {ticks.map((tk, i) => (
            <g key={i}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={tk.y}
                y2={tk.y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="1"
              />
              <text
                x={PAD.left - 8}
                y={tk.y}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize="11"
                fill="currentColor"
              >
                {fmt(tk.v)}
              </text>
            </g>
          ))}
        </g>

        {/* x endpoints */}
        <g className="text-white/40">
          <text x={PAD.left} y={H - 6} textAnchor="start" fontSize="11" fill="currentColor">
            {shortDate(new Date(xMin).toISOString())}
          </text>
          <text x={W - PAD.right} y={H - 6} textAnchor="end" fontSize="11" fill="currentColor">
            {shortDate(new Date(xMin + xSpan).toISOString())}
          </text>
        </g>

        <path d={area} fill={`url(#${gradId})`} />
        <polyline
          points={line}
          fill="none"
          stroke={LINE}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* latest point marker */}
        <circle
          cx={sx(points[points.length - 1].t)}
          cy={sy(points[points.length - 1].value)}
          r="4"
          fill={LINE}
        />

        {/* hover crosshair */}
        {hp && (
          <g>
            <line
              x1={sx(hp.t)}
              x2={sx(hp.t)}
              y1={PAD.top}
              y2={PAD.top + INNER_H}
              stroke="#ffffff"
              strokeOpacity="0.25"
              strokeWidth="1"
            />
            <circle cx={sx(hp.t)} cy={sy(hp.value)} r="4.5" fill="#fff" />
            <circle cx={sx(hp.t)} cy={sy(hp.value)} r="4.5" fill={LINE} fillOpacity="0.9" />
          </g>
        )}
      </svg>

      {/* HTML tooltip, positioned by percentage so it tracks the viewBox at any width */}
      {hp && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-white/10 bg-black/90 px-2.5 py-1.5 text-center shadow-lg"
          style={{
            left: `${(sx(hp.t) / W) * 100}%`,
            top: `${(sy(hp.value) / H) * 100 - 3}%`,
          }}
        >
          <div className="text-sm font-semibold tabular-nums text-white">
            {fmt(hp.value)}
          </div>
          <div className="mt-0.5 whitespace-nowrap text-[11px] text-white/50">
            {shortDate(new Date(hp.t).toISOString())}
          </div>
        </div>
      )}
    </div>
  );
}
