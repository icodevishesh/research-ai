"use client";

import { memo, useCallback, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { fmt, pct, shortDate } from "@/lib/format";
import { PLATFORM_LABEL } from "@/lib/platforms";
import type { Platform, Post } from "@/lib/types";
import { useResearchStore, type SortKey } from "@/store/research";
import { Card, PlatformBadge } from "./ui";

const PAGE_SIZE = 8;

const SORTS: { key: SortKey; label: string }[] = [
  { key: "views", label: "Most viewed" },
  { key: "engagementRate", label: "Highest engagement" },
  { key: "publishedAt", label: "Newest" },
];

const PostRow = memo(function PostRow({
  post,
  rank,
}: {
  post: Post;
  rank: number;
}) {
  return (
    <li className="flex gap-4 rounded-xl border border-white/10 bg-ink-soft p-4">
      <span className="w-6 shrink-0 pt-0.5 text-sm font-medium text-white/40">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium md:text-base">{post.title}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
          <PlatformBadge platform={post.platform} />
          <span>{post.format}</span>
          <span aria-hidden>·</span>
          <span>{shortDate(post.publishedAt)}</span>
        </div>
      </div>
      <dl className="grid shrink-0 grid-cols-3 gap-4 text-right text-xs">
        <div>
          <dt className="text-white/50">Views</dt>
          <dd className="text-sm font-medium">{fmt(post.views)}</dd>
        </div>
        <div>
          <dt className="text-white/50">Likes</dt>
          <dd className="text-sm font-medium">{fmt(post.likes)}</dd>
        </div>
        <div>
          <dt className="text-white/50">Eng.</dt>
          <dd className="text-sm font-medium text-brand-light">
            {pct(post.engagementRate)}
          </dd>
        </div>
      </dl>
    </li>
  );
});

function ContentTable({ posts }: { posts: Post[] }) {
  const { page, sortKey, platformFilter } = useResearchStore(
    useShallow((s) => ({
      page: s.page,
      sortKey: s.sortKey,
      platformFilter: s.platformFilter,
    })),
  );
  const setPage = useResearchStore((s) => s.setPage);
  const setSortKey = useResearchStore((s) => s.setSortKey);
  const setPlatformFilter = useResearchStore((s) => s.setPlatformFilter);

  const platforms = useMemo(
    () => [...new Set(posts.map((p) => p.platform))] as Platform[],
    [posts],
  );

  const sorted = useMemo(() => {
    const list =
      platformFilter === "all"
        ? posts
        : posts.filter((p) => p.platform === platformFilter);
    return [...list].sort((a, b) =>
      sortKey === "publishedAt"
        ? +new Date(b.publishedAt) - +new Date(a.publishedAt)
        : b[sortKey] - a[sortKey],
    );
  }, [posts, sortKey, platformFilter]);

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);

  const rows = useMemo(
    () => sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    [sorted, current],
  );

  const onSort = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) =>
      setSortKey(e.target.value as SortKey),
    [setSortKey],
  );

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by platform">
          {(["all", ...platforms] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={platformFilter === p}
              onClick={() => setPlatformFilter(p)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${
                platformFilter === p
                  ? "border-brand-light bg-brand/25 text-white"
                  : "border-white/10 text-white/60 hover:text-white"
              }`}
            >
              {p === "all" ? "All" : PLATFORM_LABEL[p]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-white/60">
          Sort by
          <select
            value={sortKey}
            onChange={onSort}
            className="rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-sm text-white focus:outline focus:outline-2 focus:outline-brand-light"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </Card>

      <ul className="space-y-3">
        {rows.map((p, i) => (
          <PostRow key={p.id} post={p} rank={(current - 1) * PAGE_SIZE + i + 1} />
        ))}
      </ul>

      <nav
        aria-label="Pagination"
        className="flex flex-wrap items-center justify-between gap-3 pt-1"
      >
        <p className="text-sm text-white/60">
          Showing {(current - 1) * PAGE_SIZE + 1}–
          {Math.min(current * PAGE_SIZE, sorted.length)} of {sorted.length}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current === 1}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-sm transition hover:border-brand-light disabled:opacity-40"
          >
            Prev
          </button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-current={n === current ? "page" : undefined}
              onClick={() => setPage(n)}
              className={`h-8 w-8 rounded-lg text-sm transition ${
                n === current
                  ? "bg-brand text-white"
                  : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current === pages}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-sm transition hover:border-brand-light disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  );
}

export default memo(ContentTable);
