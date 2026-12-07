"use client";

import { memo, useMemo } from "react";
import { stepsFor, useResearchStore } from "@/store/research";
import { Card } from "./ui";

function ProgressCard() {
  const competitor = useResearchStore((s) => s.competitor);
  const platforms = useResearchStore((s) => s.platforms);
  const step = useResearchStore((s) => s.step);

  const steps = useMemo(() => stepsFor(platforms), [platforms]);
  const percent = Math.round(((step + 0.5) / steps.length) * 100);

  return (
    <Card className="animate-fade-up p-6" >
      <div role="status" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 animate-glow rounded-full bg-brand-light" />
          <h2 className="text-lg font-medium">
            Researching <span className="text-brand-light">{competitor}</span>
          </h2>
        </div>

        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-brand-light transition-all duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>

        <ol className="mt-6 space-y-3">
          {steps.map((label, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={label} className="flex items-center gap-3 text-sm">
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-medium ${
                    done
                      ? "bg-brand text-white"
                      : current
                        ? "border border-brand-light text-brand-light"
                        : "border border-white/20 text-white/40"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span
                  className={
                    done ? "text-white/60" : current ? "text-white" : "text-white/40"
                  }
                >
                  {label}
                  {current ? "…" : ""}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}

export default memo(ProgressCard);
