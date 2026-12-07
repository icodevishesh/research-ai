import type {
  Idea,
  Improvement,
  Platform,
  PlatformStat,
  Post,
  PostFormat,
  Report,
  Trend,
} from "./types";
import { PLATFORM_LABEL } from "./platforms";

/**
 * Deterministic demo data so the UI can be built and tested before the
 * Apify actors are wired in. Replace `buildMockReport` with the output of
 * `lib/apify.ts` once live scraping is connected.
 */

const TOPICS = [
  "Behind the scenes",
  "Product tutorials",
  "Customer stories",
  "Industry hot takes",
  "Trend remixes",
  "Myth busting",
  "Founder-led content",
  "Community challenges",
  "Quick tips",
  "Comparisons",
];

const HOOKS = [
  "5 mistakes everyone makes",
  "The truth nobody tells you",
  "How we did it in 30 days",
  "Stop doing this today",
  "What changed this year",
  "Watch this before you buy",
  "We tested it so you don't have to",
  "A day in the life",
];

const FORMATS: Record<Platform, PostFormat[]> = {
  instagram: ["Reel", "Carousel", "Image"],
  x: ["Thread", "Post", "Image"],
  youtube: ["Short", "Video"],
};

const SCALE: Record<Platform, number> = {
  instagram: 90_000,
  x: 40_000,
  youtube: 220_000,
};

function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

export function buildMockReport(
  competitor: string,
  platforms: Platform[],
): Report {
  const rand = seeded(`${competitor.toLowerCase()}|${platforms.join(",")}`);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const now = Date.now();

  const posts: Post[] = platforms.flatMap((platform) =>
    Array.from({ length: 14 }, (_, i): Post => {
      const topic = pick(TOPICS);
      const views = Math.round(SCALE[platform] * (0.15 + rand() * rand() * 4));
      const likes = Math.round(views * (0.02 + rand() * 0.06));
      const comments = Math.round(likes * (0.03 + rand() * 0.08));
      const shares = Math.round(likes * (0.02 + rand() * 0.1));
      return {
        id: `${platform}-${i}`,
        platform,
        title: `${topic}: ${pick(HOOKS)}`,
        format: pick(FORMATS[platform]),
        topic,
        url: "#",
        publishedAt: new Date(
          now - Math.floor(rand() * 60) * 86_400_000,
        ).toISOString(),
        views,
        likes,
        comments,
        shares,
        engagementRate: ((likes + comments + shares) / views) * 100,
      };
    }),
  );
  posts.sort((a, b) => b.views - a.views);

  const byTopic = new Map<
    string,
    { views: number; platforms: Set<Platform>; top: Post }
  >();
  for (const p of posts) {
    const e = byTopic.get(p.topic);
    if (e) {
      e.views += p.views;
      e.platforms.add(p.platform);
    } else {
      byTopic.set(p.topic, {
        views: p.views,
        platforms: new Set([p.platform]),
        top: p,
      });
    }
  }
  const ranked = [...byTopic.entries()].sort((a, b) => b[1].views - a[1].views);

  const trends: Trend[] = ranked.slice(0, 5).map(([topic, v], i) => ({
    id: `trend-${i}`,
    topic,
    momentum: Math.round(10 + rand() * 170),
    totalViews: v.views,
    platforms: [...v.platforms],
    summary: `${topic} posts earn the largest share of ${competitor}'s reach, led by "${v.top.title}".`,
    hashtags: [`#${slug(topic)}`, `#${slug(competitor)}`],
  }));

  const ideas: Idea[] = ranked.slice(0, 6).map(([topic, v], i) => {
    const platform = platforms[i % platforms.length];
    const effort = (["Low", "Medium", "High"] as const)[i % 3];
    return {
      id: `idea-${i}`,
      title: `${topic} series for ${PLATFORM_LABEL[platform]}`,
      hook: pick(HOOKS),
      format: pick(FORMATS[platform]),
      platform,
      effort,
      rationale: `${topic} is a top performer for ${competitor}. Put your own angle on it rather than copying their format.`,
      basedOn: v.top.title,
    };
  });

  const improvements: Improvement[] = [
    {
      id: "imp-0",
      area: "Posting cadence",
      gap: `${competitor} posts more consistently than most brands in this space.`,
      action: "Move to a fixed weekly schedule with at least one short-form video per platform.",
      impact: "High",
    },
    {
      id: "imp-1",
      area: "Hooks",
      gap: "Their best posts open with a bold claim in the first two seconds.",
      action: "Rewrite your first line or frame to lead with the payoff, then test two variants.",
      impact: "High",
    },
    {
      id: "imp-2",
      area: "Community",
      gap: "Comment-to-like ratio is higher on their challenge and Q&A posts.",
      action: "Add a clear question or prompt to every post and reply within the first hour.",
      impact: "Medium",
    },
    {
      id: "imp-3",
      area: "Repurposing",
      gap: "The same idea appears across platforms in a native format each time.",
      action: "Turn each long video into a Short, a Reel and an X thread.",
      impact: "Medium",
    },
  ];

  const stats: PlatformStat[] = platforms.map((platform) => {
    const own = posts.filter((p) => p.platform === platform);
    return {
      platform,
      followers: Math.round(SCALE[platform] * (5 + rand() * 20)),
      avgViews: Math.round(own.reduce((s, p) => s + p.views, 0) / own.length),
      avgEngagement:
        own.reduce((s, p) => s + p.engagementRate, 0) / own.length,
      postsPerWeek: Math.round((2 + rand() * 10) * 10) / 10,
    };
  });

  return {
    id: `${slug(competitor)}-${now}`,
    competitor,
    platforms,
    generatedAt: new Date(now).toISOString(),
    source: "mock",
    summary: `${competitor} gets most of its reach from ${trends[0].topic.toLowerCase()} and ${trends[1]?.topic.toLowerCase() ?? "short-form"} content. Short, hook-first videos outperform static posts, and community prompts drive the highest engagement rates.`,
    stats,
    posts,
    trends,
    ideas,
    improvements,
  };
}
