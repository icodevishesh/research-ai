"use client";

import { memo, useCallback, useState, type FormEvent } from "react";
import { ALL_PLATFORMS, PLATFORM_LABEL } from "@/lib/platforms";
import { useResearchStore } from "@/store/research";

function PromptBar() {
  const [value, setValue] = useState("");
  const platforms = useResearchStore((s) => s.platforms);
  const busy = useResearchStore((s) => s.status === "running");
  const togglePlatform = useResearchStore((s) => s.togglePlatform);
  const run = useResearchStore((s) => s.run);

  const onSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const v = value.trim();
      if (!v || busy) return;
      void run(v);
    },
    [value, busy, run],
  );

  return (
    <form onSubmit={onSubmit} className="w-full">
      <div className="rounded-2xl bg-gradient-to-r from-brand to-brand-light p-px shadow-[0_0_48px_-14px_#7E00CC]">
        <div className="rounded-2xl bg-ink-soft p-3">
          <label htmlFor="competitor" className="sr-only">
            Competitor name
          </label>
          <div className="flex items-center gap-3">
            <input
              id="competitor"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              disabled={busy}
              autoComplete="off"
              placeholder="Enter a competitor name or handle…"
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-base text-white placeholder:text-white/40 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || !value.trim()}
              className="shrink-0 rounded-xl bg-brand px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-light hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Researching…" : "Research"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 px-1 pt-3">
            <span className="text-xs text-white/50">Platforms</span>
            {ALL_PLATFORMS.map((p) => {
              const on = platforms.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  disabled={busy}
                  aria-pressed={on}
                  onClick={() => togglePlatform(p)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-50 ${
                    on
                      ? "border-brand-light bg-brand/25 text-white"
                      : "border-white/10 text-white/50 hover:text-white"
                  }`}
                >
                  {PLATFORM_LABEL[p]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </form>
  );
}

export default memo(PromptBar);
