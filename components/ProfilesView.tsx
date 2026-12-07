"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  ApiError,
  connectionsApi,
  type ConnectionResponse,
  type Relationship,
} from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { handleSessionError } from "@/lib/useAuthGuard";
import { messageForError } from "@/components/auth";
import { AddProfileForm, ConnectionCard } from "@/components/connections";

/**
 * Lists and manages profiles of a single relationship (own or competitor).
 * Each relationship has its own page, so there's no own/competitor filter here —
 * the list is scoped by `relationship` and new profiles are locked to it.
 */
export function ProfilesView({
  relationship,
  title,
  subtitle,
  listHeading,
  emptyText,
}: {
  relationship: Relationship;
  title: string;
  subtitle: string;
  listHeading: string;
  emptyText: string;
}) {
  const router = useRouter();
  // The dashboard layout gates auth, so a token is guaranteed here.
  const token = useAuthStore((s) => s.token);
  const clear = useAuthStore((s) => s.clear);

  const [items, setItems] = useState<ConnectionResponse[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSessionError = useCallback(
    (err: unknown) => handleSessionError(err, clear, (href) => router.replace(href)),
    [clear, router],
  );

  const load = useCallback(
    async (nextCursor: string | null) => {
      if (!token) return;
      setError(null);
      try {
        const res = await connectionsApi.list(token, {
          relationship,
          cursor: nextCursor,
          limit: 20,
        });
        setItems((prev) => (nextCursor ? [...prev, ...res.items] : res.items));
        setCursor(res.next_cursor);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onSessionError(err);
        else setError(messageForError(err));
      }
    },
    [token, relationship, onSessionError],
  );

  useEffect(() => {
    setLoading(true);
    void load(null).finally(() => setLoading(false));
  }, [load]);

  const reload = useCallback(() => {
    setLoading(true);
    void load(null).finally(() => setLoading(false));
  }, [load]);

  if (!token) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-white/60">{subtitle}</p>

      <div className="mt-6">
        <AddProfileForm token={token} onAdded={reload} lockRelationship={relationship} />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{listHeading}</h2>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading profiles…
        </div>
      ) : error ? (
        <p role="alert" className="py-6 text-sm text-brand-light">
          {error}
        </p>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-sm text-white/50">{emptyText}</p>
      ) : (
        <>
          <ul className="mt-4 space-y-3">
            {items.map((c) => (
              <ConnectionCard
                key={c.id}
                connection={c}
                token={token}
                onChanged={reload}
                onError={onSessionError}
              />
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
              className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-sm text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
