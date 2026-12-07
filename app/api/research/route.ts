import { NextResponse } from "next/server";
import { apifyConfigured, runApifyResearch } from "@/lib/apify";
import { buildMockReport } from "@/lib/mock";
import { ALL_PLATFORMS } from "@/lib/platforms";
import type { Platform, Report } from "@/lib/types";

// Server-side cache: repeat lookups skip the (slow, paid) scrape.
const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 100;
const cache = new Map<string, { at: number; report: Report }>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    competitor?: unknown;
    platforms?: unknown;
  } | null;

  const competitor =
    typeof body?.competitor === "string" ? body.competitor.trim() : "";
  const platforms = Array.isArray(body?.platforms)
    ? (body.platforms.filter((p): p is Platform =>
        ALL_PLATFORMS.includes(p as Platform),
      ) as Platform[])
    : [];

  if (competitor.length < 1 || competitor.length > 80 || platforms.length === 0) {
    return NextResponse.json(
      { error: "Provide a competitor name (1–80 chars) and at least one platform." },
      { status: 400 },
    );
  }

  const key = `${competitor.toLowerCase()}|${[...platforms].sort().join(",")}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ ...hit.report, cached: true });
  }

  try {
    let report: Report;
    if (apifyConfigured()) {
      report = await runApifyResearch(competitor, platforms);
    } else {
      await sleep(3200); // simulate scrape + analysis latency
      report = buildMockReport(competitor, platforms);
    }

    if (cache.size >= MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.set(key, { at: Date.now(), report });
    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Research failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
