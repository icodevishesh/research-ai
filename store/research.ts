"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ALL_PLATFORMS, PLATFORM_LABEL } from "@/lib/platforms";
import type { HistoryItem, Platform, Report } from "@/lib/types";

export type Tab = "overview" | "content" | "trends" | "ideas" | "improve";
export type SortKey = "views" | "engagementRate" | "publishedAt";
export type Status = "idle" | "running" | "done" | "error";

export const makeKey = (competitor: string, platforms: Platform[]) =>
  `${competitor.trim().toLowerCase()}|${[...platforms].sort().join(",")}`;

export const stepsFor = (platforms: Platform[]): string[] => [
  ...platforms.map((p) => `Scraping ${PLATFORM_LABEL[p]} profile and top posts`),
  "Detecting trending topics",
  "Generating content ideas",
  "Compiling improvement plan",
];

interface State {
  competitor: string;
  platforms: Platform[];
  status: Status;
  step: number;
  error: string | null;
  report: Report | null;
  reports: Record<string, Report>; // in-memory client cache
  history: HistoryItem[];
  savedIdeas: string[];
  tab: Tab;
  page: number;
  sortKey: SortKey;
  platformFilter: Platform | "all";

  togglePlatform: (p: Platform) => void;
  setTab: (t: Tab) => void;
  setPage: (n: number) => void;
  setSortKey: (k: SortKey) => void;
  setPlatformFilter: (p: Platform | "all") => void;
  toggleIdea: (id: string) => void;
  reset: () => void;
  run: (competitor: string, platforms?: Platform[]) => Promise<void>;
}

const viewDefaults = {
  tab: "overview" as Tab,
  page: 1,
  sortKey: "views" as SortKey,
  platformFilter: "all" as const,
};

export const useResearchStore = create<State>()(
  persist(
    (set, get) => ({
      competitor: "",
      platforms: ALL_PLATFORMS,
      status: "idle",
      step: 0,
      error: null,
      report: null,
      reports: {},
      history: [],
      savedIdeas: [],
      ...viewDefaults,

      togglePlatform: (p) =>
        set((s) => {
          const has = s.platforms.includes(p);
          if (has && s.platforms.length === 1) return s; // keep at least one
          return {
            platforms: has
              ? s.platforms.filter((x) => x !== p)
              : ALL_PLATFORMS.filter((x) => x === p || s.platforms.includes(x)),
          };
        }),

      setTab: (tab) => set({ tab }),
      setPage: (page) => set({ page }),
      setSortKey: (sortKey) => set({ sortKey, page: 1 }),
      setPlatformFilter: (platformFilter) => set({ platformFilter, page: 1 }),
      toggleIdea: (id) =>
        set((s) => ({
          savedIdeas: s.savedIdeas.includes(id)
            ? s.savedIdeas.filter((x) => x !== id)
            : [...s.savedIdeas, id],
        })),

      reset: () =>
        set({ status: "idle", report: null, error: null, step: 0, ...viewDefaults }),

      run: async (rawCompetitor, platformsArg) => {
        const competitor = rawCompetitor.trim();
        const platforms = platformsArg ?? get().platforms;
        if (!competitor || get().status === "running") return;

        const key = makeKey(competitor, platforms);

        const finish = (report: Report) =>
          set((s) => ({
            report,
            competitor,
            platforms,
            status: "done",
            error: null,
            reports: { ...s.reports, [key]: report },
            history: [
              { key, competitor, platforms, generatedAt: report.generatedAt },
              ...s.history.filter((h) => h.key !== key),
            ].slice(0, 15),
            ...viewDefaults,
          }));

        const cached = get().reports[key];
        if (cached) {
          finish(cached);
          return;
        }

        set({ competitor, platforms, status: "running", step: 0, error: null });
        const last = stepsFor(platforms).length - 1;
        const timer = setInterval(
          () => set((s) => ({ step: Math.min(s.step + 1, last) })),
          900,
        );

        try {
          const res = await fetch("/api/research", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ competitor, platforms }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error ?? "Research failed.");
          finish(data as Report);
        } catch (e) {
          set({
            status: "error",
            error: e instanceof Error ? e.message : "Something went wrong.",
          });
        } finally {
          clearInterval(timer);
        }
      },
    }),
    {
      name: "rival-iq",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ history: s.history, savedIdeas: s.savedIdeas }),
      skipHydration: true, // rehydrated in the dashboard layout to avoid SSR mismatch
    },
  ),
);
