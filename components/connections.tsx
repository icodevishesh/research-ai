"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  EyeOff,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  ApiError,
  connectionsApi,
  FINAL_JOB_STATES,
  type ConnectionResponse,
  type MetricResponse,
  type Platform,
  type PostResponse,
  type Relationship,
  type SyncJobResponse,
  type TranscriptResponse,
} from "@/lib/api";
import {
  connectionName,
  formatMetricValue,
  JOB_STATE_LABEL,
  MEDIA_TYPE_LABEL,
  metricLabel,
  PLATFORM_DOT,
  PLATFORM_LABEL,
  postPublishedLabel,
  TRANSCRIPT_METHOD_LABEL,
  TRANSCRIPT_STATUS_LABEL,
} from "@/lib/connections";
import { fmt, longDate } from "@/lib/format";
import { messageForError } from "@/components/auth";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrendChart, type TrendPoint } from "@/components/TrendChart";

// ---- small presentational bits ----

export function PlatformTag({ platform }: { platform: Platform }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black px-2.5 py-1 text-xs font-medium text-white/80">
      <span className={`h-2 w-2 rounded-full ${PLATFORM_DOT[platform]}`} />
      {PLATFORM_LABEL[platform]}
    </span>
  );
}

export function RelationshipBadge({ relationship }: { relationship: Relationship }) {
  const competitor = relationship === "competitor";
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        competitor
          ? "bg-brand/20 text-brand-light"
          : "bg-white/10 text-white/70"
      }`}
    >
      {competitor ? "Competitor" : "Your profile"}
    </span>
  );
}

export function SampleDataBadge() {
  return (
    <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
      Sample data
    </span>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <p role="alert" className="text-sm text-brand-light">
      {message}
    </p>
  );
}

// ---- relationship toggle (PATCH) ----

export function RelationshipToggle({
  value,
  onChange,
  disabled,
}: {
  value: Relationship;
  onChange: (next: Relationship) => void;
  disabled?: boolean;
}) {
  const options: Relationship[] = ["own", "competitor"];
  return (
    <div
      role="group"
      aria-label="Profile type"
      className="inline-flex rounded-lg border border-white/10 bg-black p-0.5 text-xs"
    >
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            disabled={disabled || active}
            aria-pressed={active}
            onClick={() => onChange(opt)}
            className={`rounded-md px-2.5 py-1 font-medium transition disabled:cursor-default ${
              active
                ? "bg-brand text-white"
                : "text-white/60 hover:text-white disabled:opacity-50"
            }`}
          >
            {opt === "own" ? "Your profile" : "Competitor"}
          </button>
        );
      })}
    </div>
  );
}

// ---- add profile form (POST) ----

export function AddProfileForm({
  token,
  onAdded,
  lockRelationship,
}: {
  token: string;
  onAdded: (created: ConnectionResponse) => void;
  /** When set, the form always adds this type and hides the own/competitor toggle. */
  lockRelationship?: Relationship;
}) {
  const [mode, setMode] = useState<"username" | "link">("username");
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [username, setUsername] = useState("");
  const [url, setUrl] = useState("");
  const [relationship, setRelationship] = useState<Relationship>(
    lockRelationship ?? "competitor",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const body =
        mode === "username"
          ? { platform, username: username.trim(), relationship }
          : { profile_url: url.trim(), relationship };
      const created = await connectionsApi.add(token, body);

      // Surface whether the automatic refresh actually started.
      const sync = created.initial_sync;
      if (sync && sync.status !== "queued") {
        setNote(
          "Profile added, but no refresh started" +
            (sync.reason ? ` (${sync.reason}).` : "."),
        );
      }
      setUsername("");
      setUrl("");
      onAdded(created);
    } catch (err) {
      setError(messageForError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-white/10 bg-ink-soft p-4 md:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Add a profile</h2>
        <div className="inline-flex rounded-lg border border-white/10 bg-black p-0.5 text-xs">
          {(["username", "link"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                mode === m ? "bg-brand text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {m === "username" ? "Username" : "Profile link"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
        {mode === "username" ? (
          <>
            <label className="md:w-40">
              <span className="block text-xs font-medium text-white/60">Platform</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black px-3 py-2.5 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
              >
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
              </select>
            </label>
            <label className="flex-1">
              <span className="block text-xs font-medium text-white/60">Username</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="@examplecreator"
                className="mt-1 w-full rounded-xl border border-white/10 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
              />
            </label>
          </>
        ) : (
          <label className="flex-1">
            <span className="block text-xs font-medium text-white/60">Profile link</span>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              type="url"
              placeholder="https://www.instagram.com/example.competitor/"
              className="mt-1 w-full rounded-xl border border-white/10 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
            />
          </label>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {lockRelationship ? (
          <span />
        ) : (
          <RelationshipToggle value={relationship} onChange={setRelationship} disabled={busy} />
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-gradient-to-br from-brand to-brand-light px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light disabled:opacity-50"
        >
          {busy ? "Adding…" : "Add profile"}
        </button>
      </div>

      <p className="mt-3 text-xs text-white/40">
        Profiles aren&apos;t verified — adding one doesn&apos;t mean you own it.
      </p>
      {error && <div className="mt-2"><ErrorText message={error} /></div>}
      {note && <p className="mt-2 text-xs text-amber-300">{note}</p>}
    </form>
  );
}

// ---- a profile row in the list ----

export function ConnectionCard({
  connection,
  token,
  onChanged,
  onError,
}: {
  connection: ConnectionResponse;
  token: string;
  onChanged: () => void;
  onError: (err: unknown) => void;
}) {
  const [relationship, setRelationship] = useState<Relationship>(connection.relationship);
  const [busy, setBusy] = useState(false);
  const [confirmHide, setConfirmHide] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function changeRelationship(next: Relationship) {
    if (busy || next === relationship) return;
    setBusy(true);
    setError(null);
    const prev = relationship;
    setRelationship(next); // optimistic
    try {
      await connectionsApi.updateRelationship(token, connection.id, next);
      onChanged();
    } catch (err) {
      setRelationship(prev);
      if (err instanceof ApiError && err.status === 401) onError(err);
      else setError(messageForError(err));
    } finally {
      setBusy(false);
    }
  }

  async function hide() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await connectionsApi.remove(token, connection.id);
      onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onError(err);
      else setError(messageForError(err));
      setBusy(false);
      setConfirmHide(false);
    }
  }

  return (
    <li className="rounded-2xl border border-white/10 bg-ink-soft p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href={`/connections/${connection.id}`}
              className="truncate text-base font-medium hover:text-brand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light"
            >
              {connectionName(connection)}
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <PlatformTag platform={connection.platform} />
            <RelationshipBadge relationship={relationship} />
            <span className="text-xs text-white/40">
              Added {longDate(connection.created_at)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <RelationshipToggle
            value={relationship}
            onChange={changeRelationship}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => setConfirmHide(true)}
            disabled={busy}
            title="Hide this profile and its data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            <EyeOff className="h-3.5 w-3.5" /> Hide
          </button>
        </div>
      </div>
      {error && <div className="mt-2"><ErrorText message={error} /></div>}

      <ConfirmModal
        open={confirmHide}
        title={`Hide ${connectionName(connection)}?`}
        confirmLabel="Hide profile"
        busyLabel="Hiding…"
        busy={busy}
        onConfirm={hide}
        onCancel={() => setConfirmHide(false)}
      >
        This hides the profile and its data from your workspace and cancels any
        refresh in progress. Its records are kept and it can be added again later.
      </ConfirmModal>
    </li>
  );
}

// ---- metric history (GET /metrics) ----

function MetricRow({ m }: { m: MetricResponse }) {
  const hasValue = m.status === "available" && m.value !== null;
  return (
    <li className="flex items-center justify-between gap-3 border-b border-white/5 py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-medium">{metricLabel(m.key)}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-white/40">
          <span>{longDate(m.collected_at)}</span>
          {m.is_sample_data && <SampleDataBadge />}
          {!m.field_verified && !m.is_sample_data && (
            <span className="text-white/30">unverified field</span>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right">
        {hasValue ? (
          <span className="text-lg font-semibold tabular-nums">
            {formatMetricValue(m.value as number)}
          </span>
        ) : (
          <span className="text-sm text-white/40">{m.status}</span>
        )}
        {m.unit && m.unit !== "count" && (
          <span className="ml-1 text-xs text-white/40">{m.unit}</span>
        )}
      </div>
    </li>
  );
}

// Which metrics to surface first in the trend selector, most-telling first.
const METRIC_PRIORITY = [
  "youtube_subscribers",
  "instagram_followers",
  "youtube_views",
  "youtube_videos",
  "instagram_posts",
  "instagram_following",
];

function orderMetricKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const ia = METRIC_PRIORITY.indexOf(a);
    const ib = METRIC_PRIORITY.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
}

/**
 * Turn a metric's history into chart points. Sample and real values must never
 * share a chart, so we prefer real points; only when there aren't two real
 * points do we fall back to sample (and the caller labels the chart as sample).
 */
function toTrendPoints(items: MetricResponse[]): { points: TrendPoint[]; sample: boolean } {
  const usable = items.filter((m) => m.status === "available" && m.value !== null);
  const build = (rows: MetricResponse[]): TrendPoint[] => {
    const byTime = new Map<number, number>();
    for (const m of rows) byTime.set(Date.parse(m.collected_at), m.value as number);
    return [...byTime.entries()]
      .map(([t, value]) => ({ t, value }))
      .sort((p, q) => p.t - q.t);
  };
  const real = build(usable.filter((m) => !m.is_sample_data));
  if (real.length >= 2) return { points: real, sample: false };
  const sample = build(usable.filter((m) => m.is_sample_data));
  if (sample.length >= 2) return { points: sample, sample: true };
  return { points: real.length ? real : sample, sample: sample.length > 0 && real.length === 0 };
}

export function MetricTrends({
  token,
  connectionId,
  onError,
}: {
  token: string;
  connectionId: string;
  onError: (err: unknown) => void;
}) {
  const [keys, setKeys] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, MetricResponse[]>>({});
  const [loading, setLoading] = useState(true);
  const [seriesLoading, setSeriesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Discover which metrics this profile has, then default to the most telling.
  useEffect(() => {
    setLoading(true);
    connectionsApi
      .metrics(token, connectionId, { limit: 50 })
      .then((res) => {
        const available = res.items.filter(
          (m) => m.status === "available" && m.value !== null,
        );
        const unique = orderMetricKeys([...new Set(available.map((m) => m.key))]);
        setKeys(unique);
        setSelected(unique[0] ?? null);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onError(err);
        else setError(messageForError(err));
      })
      .finally(() => setLoading(false));
  }, [token, connectionId, onError]);

  // Load the selected metric's full series (one metric → up to 50 points).
  useEffect(() => {
    if (!selected || cache[selected]) return;
    setSeriesLoading(true);
    connectionsApi
      .metrics(token, connectionId, { metric: selected, limit: 50 })
      .then((res) => setCache((c) => ({ ...c, [selected]: res.items })))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onError(err);
        else setError(messageForError(err));
      })
      .finally(() => setSeriesLoading(false));
  }, [token, connectionId, selected, cache, onError]);

  const { points, sample } = useMemo(
    () => (selected && cache[selected] ? toTrendPoints(cache[selected]) : { points: [], sample: false }),
    [selected, cache],
  );

  const headline = useMemo(() => {
    if (points.length < 2) return null;
    const first = points[0];
    const last = points[points.length - 1];
    const delta = last.value - first.value;
    const pctChange = first.value !== 0 ? (delta / Math.abs(first.value)) * 100 : null;
    return { last, delta, pctChange };
  }, [points]);

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-soft p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Trends</h2>
        {keys.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {keys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSelected(k)}
                aria-pressed={selected === k}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  selected === k
                    ? "bg-brand text-white"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                {metricLabel(k)}
              </button>
            ))}
          </div>
        )}
      </div>

      {sample && (
        <p className="mt-2 text-xs text-amber-300">
          This trend is made-up sample data.
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : error ? (
        <div className="py-6"><ErrorText message={error} /></div>
      ) : keys.length === 0 ? (
        <div className="py-10 text-center">
          <RefreshCw className="mx-auto h-5 w-5 text-white/30" />
          <p className="mt-2 text-sm text-white/60">No metrics to chart yet.</p>
          <p className="mt-1 text-xs text-white/40">
            Values appear after a refresh collects them.
          </p>
        </div>
      ) : seriesLoading && points.length === 0 ? (
        <div className="flex items-center gap-2 py-10 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : points.length < 2 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-white/60">Not enough history to show a trend.</p>
          <p className="mt-1 text-xs text-white/40">
            {selected ? metricLabel(selected) : "This metric"} needs at least two
            refreshes.
          </p>
        </div>
      ) : (
        <>
          {headline && (
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-semibold tabular-nums">
                {formatMetricValue(headline.last.value)}
              </span>
              <span
                className={`text-sm font-medium tabular-nums ${
                  headline.delta >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {headline.delta >= 0 ? "▲" : "▼"} {fmt(Math.abs(headline.delta))}
                {headline.pctChange !== null &&
                  ` (${headline.delta >= 0 ? "+" : "−"}${Math.abs(
                    headline.pctChange,
                  ).toFixed(1)}%)`}
              </span>
              <span className="text-xs text-white/40">
                over {points.length} data points
              </span>
            </div>
          )}
          <div className="mt-3">
            <TrendChart points={points} />
          </div>
        </>
      )}
    </section>
  );
}

export function MetricsHistory({
  token,
  connectionId,
  onError,
}: {
  token: string;
  connectionId: string;
  onError: (err: unknown) => void;
}) {
  const [items, setItems] = useState<MetricResponse[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (nextCursor: string | null) => {
      try {
        const res = await connectionsApi.metrics(token, connectionId, {
          cursor: nextCursor,
          limit: 20,
        });
        setItems((prev) => (nextCursor ? [...prev, ...res.items] : res.items));
        setCursor(res.next_cursor);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onError(err);
        else setError(messageForError(err));
      }
    },
    [token, connectionId, onError],
  );

  useEffect(() => {
    setLoading(true);
    void load(null).finally(() => setLoading(false));
  }, [load]);

  const anySample = items.some((m) => m.is_sample_data);

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-soft p-4 md:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Metric history</h2>
        <span className="text-xs text-white/40">Newest first</span>
      </div>

      {anySample && (
        <p className="mt-2 text-xs text-amber-300">
          Some values are made-up sample data and are labelled below.
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : error ? (
        <div className="py-6"><ErrorText message={error} /></div>
      ) : items.length === 0 ? (
        <div className="py-8 text-center">
          <RefreshCw className="mx-auto h-5 w-5 text-white/30" />
          <p className="mt-2 text-sm text-white/60">No metric history yet.</p>
          <p className="mt-1 text-xs text-white/40">
            Profile values appear after a refresh. The list stays empty while
            refreshing is turned off.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-2">
            {items.map((m, i) => (
              <MetricRow key={`${m.key}-${m.collected_at}-${i}`} m={m} />
            ))}
          </ul>
          {cursor && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => {
                setLoadingMore(true);
                void load(cursor).finally(() => setLoadingMore(false));
              }}
              className="mt-3 w-full rounded-xl border border-white/10 py-2 text-sm text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </>
      )}
    </section>
  );
}

// ---- refresh / sync (POST + poll) ----

const POLL_FIRST_MS = 3000; // check every 3s at first…
const POLL_NEXT_MS = 10000; // …then every 10s, per the API guidance.

export function RefreshPanel({
  token,
  connectionId,
  onRefreshed,
  onError,
}: {
  token: string;
  connectionId: string;
  onRefreshed: () => void;
  onError: (err: unknown) => void;
}) {
  const [job, setJob] = useState<SyncJobResponse | null>(null);
  const [active, setActive] = useState(false); // request in flight or polling
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const poll = useCallback(
    (jobId: string, delay: number) => {
      timerRef.current = setTimeout(async () => {
        if (cancelledRef.current) return;
        try {
          const next = await connectionsApi.syncJob(token, jobId);
          if (cancelledRef.current) return;
          setJob(next);
          if (FINAL_JOB_STATES.includes(next.status)) {
            setActive(false);
            onRefreshed();
            return;
          }
          // needs_attention is handled by an operator — stop active polling.
          if (next.status === "needs_attention") {
            setActive(false);
            return;
          }
          poll(jobId, POLL_NEXT_MS);
        } catch (err) {
          if (cancelledRef.current) return;
          setActive(false);
          if (err instanceof ApiError && err.status === 401) onError(err);
          else setError(messageForError(err));
        }
      }, delay);
    },
    [token, onRefreshed, onError],
  );

  async function start() {
    if (active) return;
    setActive(true);
    setError(null);
    try {
      // A fresh key per user-initiated refresh.
      const key =
        globalThis.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const j = await connectionsApi.sync(token, connectionId, key);
      if (cancelledRef.current) return;
      setJob(j);
      if (FINAL_JOB_STATES.includes(j.status)) {
        setActive(false);
        onRefreshed();
      } else if (j.status === "needs_attention") {
        setActive(false);
      } else {
        poll(j.id, POLL_FIRST_MS);
      }
    } catch (err) {
      if (cancelledRef.current) return;
      setActive(false);
      if (err instanceof ApiError && err.status === 401) onError(err);
      else setError(messageForError(err));
    }
  }

  const done = job && FINAL_JOB_STATES.includes(job.status);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={start}
        disabled={active}
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-ink-soft px-3.5 py-2 text-sm font-medium transition hover:border-brand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light disabled:opacity-60"
      >
        <RefreshCw className={`h-4 w-4 ${active ? "animate-spin" : ""}`} />
        {active ? "Refreshing…" : "Refresh"}
      </button>

      {job && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
          <span
            className={
              job.status === "failed"
                ? "text-brand-light"
                : done
                  ? "text-white/70"
                  : "text-white/50"
            }
          >
            {JOB_STATE_LABEL[job.status]}
          </span>
          {(job.status === "succeeded" || job.status === "partial") && (
            <span className="text-white/40">
              · {job.imported_count} post{job.imported_count === 1 ? "" : "s"}
              {job.limit_reached ? " (limit reached)" : ""}
            </span>
          )}
          {job.completed_at && done && (
            <span className="text-white/30">· {longDate(job.completed_at)}</span>
          )}
          {job.is_sample_data && <SampleDataBadge />}
          {job.status === "needs_attention" && (
            <span className="text-white/40">· an operator is checking this</span>
          )}
          {job.status === "failed" && job.error_code && (
            <span className="text-white/40">· {job.error_code}</span>
          )}
        </div>
      )}
      {error && <ErrorText message={error} />}
    </div>
  );
}

// ---- posts ----

function PostMetricHistory({
  token,
  postId,
  onError,
}: {
  token: string;
  postId: string;
  onError: (err: unknown) => void;
}) {
  const [items, setItems] = useState<MetricResponse[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (loading || items) return;
    setLoading(true);
    setError(null);
    try {
      const res = await connectionsApi.postMetrics(token, postId, { limit: 20 });
      setItems(res.items);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onError(err);
      else setError(messageForError(err));
    } finally {
      setLoading(false);
    }
  }

  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 border-t border-white/5 pt-2">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
        className="inline-flex items-center gap-1 text-xs text-white/50 transition hover:text-white"
      >
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
        Metric history
      </button>
      {open && (
        <div className="mt-1">
          {loading ? (
            <div className="flex items-center gap-2 py-3 text-xs text-white/50">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
            </div>
          ) : error ? (
            <ErrorText message={error} />
          ) : items && items.length > 0 ? (
            <ul>
              {items.map((m, i) => (
                <MetricRow key={`${m.key}-${m.collected_at}-${i}`} m={m} />
              ))}
            </ul>
          ) : (
            <p className="py-3 text-xs text-white/40">No metric history for this post.</p>
          )}
        </div>
      )}
    </div>
  );
}

function PostTranscript({
  token,
  postId,
  onError,
}: {
  token: string;
  postId: string;
  onError: (err: unknown) => void;
}) {
  const [data, setData] = useState<TranscriptResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    if (loading || data) return;
    setLoading(true);
    setError(null);
    try {
      setData(await connectionsApi.transcript(token, postId));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onError(err);
      else setError(messageForError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2 border-t border-white/5 pt-2">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
        className="inline-flex items-center gap-1 text-xs text-white/50 transition hover:text-white"
      >
        <FileText className="h-3.5 w-3.5" />
        Transcript
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-2">
          {loading ? (
            <div className="flex items-center gap-2 py-2 text-xs text-white/50">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
            </div>
          ) : error ? (
            <ErrorText message={error} />
          ) : data ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/40">
                <span className="text-white/60">
                  {data.status ? TRANSCRIPT_STATUS_LABEL[data.status] : "Not applicable"}
                </span>
                {data.method && <span>· {TRANSCRIPT_METHOD_LABEL[data.method]}</span>}
                {data.language && <span>· {data.language.toUpperCase()}</span>}
                {data.is_sample_data && <SampleDataBadge />}
              </div>

              {data.text_hidden_reason === "competitor_content" ? (
                <p className="mt-2 text-xs text-white/50">
                  Transcript text isn&apos;t shown for competitor profiles
                  {data.text_length > 0
                    ? ` (${data.text_length.toLocaleString("en")} characters saved).`
                    : "."}
                </p>
              ) : data.status === "available" && data.text ? (
                <>
                  {/* Untrusted text — rendered as React text (auto-escaped), never HTML. */}
                  <p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-xs leading-relaxed text-white/80">
                    {data.text}
                  </p>
                  {data.text_shortened && (
                    <p className="mt-1 text-[11px] text-white/30">
                      Transcript was shortened by the source.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-xs text-white/40">
                  No transcript text to show.
                </p>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function PostCard({
  post,
  token,
  onError,
}: {
  post: PostResponse;
  token: string;
  onError: (err: unknown) => void;
}) {
  const dateLabel = postPublishedLabel(post);
  // Titles/captions are untrusted — rendered as React text (auto-escaped), never HTML.
  const available = post.latest_metrics.filter(
    (m) => m.status === "available" && m.value !== null,
  );

  return (
    <li className="rounded-2xl border border-white/10 bg-ink-soft p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-white/50">
        <span className="rounded-full border border-white/10 bg-black px-2 py-0.5 font-medium text-white/70">
          {MEDIA_TYPE_LABEL[post.media_type]}
        </span>
        {dateLabel && <span>{dateLabel}</span>}
        {post.is_sample_data && <SampleDataBadge />}
        {post.permalink && (
          <a
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-brand-light hover:underline"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {post.title && <p className="mt-2 text-sm font-medium">{post.title}</p>}
      {post.caption && (
        <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-white/70">
          {post.caption}
        </p>
      )}
      {post.text_shortened && (
        <p className="mt-1 text-[11px] text-white/30">Text shortened by the source.</p>
      )}

      {available.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {available.map((m) => (
            <span
              key={m.key}
              className="rounded-lg border border-white/10 bg-black px-2.5 py-1 text-xs"
            >
              <span className="text-white/50">{metricLabel(m.key)} </span>
              <span className="font-semibold tabular-nums">
                {formatMetricValue(m.value as number)}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Only videos etc. can have a transcript (null status = not applicable). */}
      {post.transcript_status !== null && (
        <PostTranscript token={token} postId={post.id} onError={onError} />
      )}

      <PostMetricHistory token={token} postId={post.id} onError={onError} />
    </li>
  );
}

export function PostsList({
  token,
  connectionId,
  onError,
}: {
  token: string;
  connectionId: string;
  onError: (err: unknown) => void;
}) {
  const [items, setItems] = useState<PostResponse[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (nextCursor: string | null) => {
      try {
        const res = await connectionsApi.posts(token, connectionId, {
          cursor: nextCursor,
          limit: 20,
        });
        setItems((prev) => (nextCursor ? [...prev, ...res.items] : res.items));
        setCursor(res.next_cursor);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onError(err);
        else setError(messageForError(err));
      }
    },
    [token, connectionId, onError],
  );

  useEffect(() => {
    setLoading(true);
    void load(null).finally(() => setLoading(false));
  }, [load]);

  const anySample = items.some((p) => p.is_sample_data);

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-soft p-4 md:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Posts</h2>
        <span className="text-xs text-white/40">Most recently collected first</span>
      </div>

      {anySample && (
        <p className="mt-2 text-xs text-amber-300">
          Some posts are made-up sample data and are labelled below.
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : error ? (
        <div className="py-6">
          <ErrorText message={error} />
        </div>
      ) : items.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-white/60">No posts yet.</p>
          <p className="mt-1 text-xs text-white/40">
            Posts appear after a refresh. The list stays empty while refreshing is
            turned off.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-3 space-y-3">
            {items.map((p) => (
              <PostCard key={p.id} post={p} token={token} onError={onError} />
            ))}
          </ul>
          {cursor && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => {
                setLoadingMore(true);
                void load(cursor).finally(() => setLoadingMore(false));
              }}
              className="mt-3 w-full rounded-xl border border-white/10 py-2 text-sm text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
