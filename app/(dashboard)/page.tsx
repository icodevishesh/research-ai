"use client";

import { useResearchStore } from "@/store/research";
import ProgressCard from "@/components/ProgressCard";
import PromptBar from "@/components/PromptBar";
import ReportView from "@/components/ReportView";
import { Card } from "@/components/ui";

export default function DashboardHome() {
  const status = useResearchStore((s) => s.status);
  const report = useResearchStore((s) => s.report);
  const error = useResearchStore((s) => s.error);

  const showHero = status === "idle" || status === "error";

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 md:px-8 md:py-12">
      {showHero ? (
        <div className="flex min-h-[60vh] flex-col justify-center">
          <div className="animate-fade-up text-center">
            <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
              Track competitors. Discover trends. Create smarter{" "}
              <span className="text-brand-light bg-clip-text font-bold">content.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-white/60">
              Get their trending content, best-performing videos, ideas for your
              own channels and a clear list of what to improve.
            </p>
          </div>

          <div className="mt-10">
            <PromptBar />
          </div>

          {status === "error" && (
            <Card className="mt-8 border-brand-light/40 p-4">
              <p role="alert" className="text-sm text-white">
                <span className="font-medium text-brand-light">Research failed.</span>{" "}
                {error}
              </p>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <PromptBar />
          {status === "running" && <ProgressCard />}
          {status === "done" && report && <ReportView report={report} />}
        </div>
      )}
    </div>
  );
}
