"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Info, Loader2, Users } from "lucide-react";
import {
  ApiError,
  comparisonsApi,
  type ComparisonResponse,
  type Platform,
} from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { handleSessionError } from "@/lib/useAuthGuard";
import { messageForError } from "@/components/auth";
import { SampleDataBadge } from "@/components/connections";
import {
  ComparisonControls,
  ComparisonHeadline,
  ProfileBreakdownCard,
} from "@/components/comparisons";
import { longDate } from "@/lib/format";

const REASON_COPY: Record<
  string,
  { title: string; body: string; href: string; cta: string }
> = {
  no_own_profiles: {
    title: "Add one of your own profiles",
    body: "Add at least one of your own profiles on this platform, then refresh it, to compare against competitors.",
    href: "/my-profiles",
    cta: "Go to my profiles",
  },
  no_competitor_profiles: {
    title: "Add a competitor profile",
    body: "Add at least one competitor profile on this platform, then refresh it, to see how you compare.",
    href: "/connections",
    cta: "Go to competitors",
  },
};

export default function ComparisonsPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const clear = useAuthStore((s) => s.clear);

  const [platform, setPlatform] = useState<Platform>("youtube");
  const [windowDays, setWindowDays] = useState(30);
  const [data, setData] = useState<ComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const onSessionError = useCallback(
    (err: unknown) => handleSessionError(err, clear, (href) => router.replace(href)),
    [clear, router],
  );

  const load = useCallback(
    async (p: Platform, w: number) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await comparisonsApi.get(token, { platform: p, windowDays: w });
        setData(res);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onSessionError(err);
        else {
          setError(messageForError(err));
          setData(null);
        }
      } finally {
        setLoading(false);
      }
    },
    [token, onSessionError],
  );

  useEffect(() => {
    void load(platform, windowDays);
  }, [platform, windowDays, load]);

  if (!token) return null;

  const reason = data?.comparison_reason
    ? REASON_COPY[data.comparison_reason]
    : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Compare</h1>
      <p className="mt-1 text-sm text-white/60">
        Your profiles vs your competitors on one platform, from saved data.
      </p>

      <div className="mt-6">
        <ComparisonControls
          platform={platform}
          windowDays={windowDays}
          onPlatform={setPlatform}
          onWindow={setWindowDays}
          busy={loading}
        />
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Comparing…
        </div>
      ) : error ? (
        <p role="alert" className="py-10 text-sm text-brand-light">
          {error}
        </p>
      ) : !data ? null : reason ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-ink-soft p-8 text-center">
          <Users className="mx-auto h-6 w-6 text-white/30" />
          <h2 className="mt-3 text-base font-medium">{reason.title}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-white/60">{reason.body}</p>
          <Link
            href={reason.href}
            className="mt-4 inline-block rounded-xl bg-gradient-to-br from-brand to-brand-light px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {reason.cta}
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/40">
            <span>
              {longDate(data.window_start)} – {longDate(data.window_end)}
            </span>
            {data.is_sample_data && <SampleDataBadge />}
          </div>

          <section>
            <h2 className="text-sm font-semibold">Where you stand</h2>
            <p className="mb-3 mt-0.5 flex items-start gap-1.5 text-xs text-white/40">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              These describe patterns, not causes. Audience, niche and paid promotion
              can explain differences.
            </p>
            <ComparisonHeadline entries={data.comparison} />
          </section>

          {data.profiles.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold">By profile</h2>
              <ul className="space-y-4">
                {data.profiles.map((p) => (
                  <ProfileBreakdownCard key={p.connection_id} profile={p} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
