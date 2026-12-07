"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, EyeOff, Loader2 } from "lucide-react";
import {
  ApiError,
  connectionsApi,
  type ConnectionResponse,
  type Relationship,
} from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { handleSessionError } from "@/lib/useAuthGuard";
import { connectionName } from "@/lib/connections";
import { longDate } from "@/lib/format";
import { messageForError } from "@/components/auth";
import {
  MetricsHistory,
  MetricTrends,
  PlatformTag,
  PostsList,
  RefreshPanel,
  RelationshipToggle,
} from "@/components/connections";
import { ConfirmModal } from "@/components/ConfirmModal";

export default function ProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const clear = useAuthStore((s) => s.clear);

  const [connection, setConnection] = useState<ConnectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmHide, setConfirmHide] = useState(false);
  // Bumped when a refresh completes, to refetch metrics and posts.
  const [reloadKey, setReloadKey] = useState(0);

  const onSessionError = useCallback(
    (err: unknown) => handleSessionError(err, clear, (href) => router.replace(href)),
    [clear, router],
  );

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    connectionsApi
      .get(token, id)
      .then(setConnection)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onSessionError(err);
        else setError(messageForError(err));
      })
      .finally(() => setLoading(false));
  }, [token, id, onSessionError]);

  async function changeRelationship(next: Relationship) {
    if (!token || !connection || busy || next === connection.relationship) return;
    setBusy(true);
    setActionError(null);
    try {
      const updated = await connectionsApi.updateRelationship(token, id, next);
      setConnection(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onSessionError(err);
      else setActionError(messageForError(err));
    } finally {
      setBusy(false);
    }
  }

  async function hide() {
    if (!token || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await connectionsApi.remove(token, id);
      router.replace(connection?.relationship === "own" ? "/my-profiles" : "/connections");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onSessionError(err);
      else setActionError(messageForError(err));
      setBusy(false);
      setConfirmHide(false);
    }
  }

  if (!token) return null;

  // Own and competitor profiles share this detail route, so route "back" to the
  // list the profile actually belongs to.
  const isOwn = connection?.relationship === "own";
  const backHref = isOwn ? "/my-profiles" : "/connections";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-sm text-white/60 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> {isOwn ? "Back to my profiles" : "Back to competitors"}
      </Link>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : error || !connection ? (
        <p role="alert" className="py-16 text-center text-sm text-brand-light">
          {error ?? "Profile not found."}
        </p>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-white/10 bg-ink-soft p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight">
                  {connectionName(connection)}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <PlatformTag platform={connection.platform} />
                  <span className="text-xs text-white/40">
                    Added {longDate(connection.created_at)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmHide(true)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
              >
                <EyeOff className="h-3.5 w-3.5" /> Hide profile
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-white/60">Profile type</span>
              <RelationshipToggle
                value={connection.relationship}
                onChange={changeRelationship}
                disabled={busy}
              />
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <RefreshPanel
                token={token}
                connectionId={id}
                onRefreshed={() => setReloadKey((k) => k + 1)}
                onError={onSessionError}
              />
            </div>

            <p className="mt-4 text-xs text-white/40">
              Not verified — adding this profile doesn&apos;t mean the user owns it.
            </p>
            {actionError && (
              <p role="alert" className="mt-2 text-sm text-brand-light">
                {actionError}
              </p>
            )}
          </section>

          <div className="mt-6">
            <MetricTrends
              key={`trends-${reloadKey}`}
              token={token}
              connectionId={id}
              onError={onSessionError}
            />
          </div>

          <div className="mt-6">
            <MetricsHistory
              key={`metrics-${reloadKey}`}
              token={token}
              connectionId={id}
              onError={onSessionError}
            />
          </div>

          <div className="mt-6">
            <PostsList
              key={`posts-${reloadKey}`}
              token={token}
              connectionId={id}
              onError={onSessionError}
            />
          </div>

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
        </>
      )}
    </div>
  );
}
