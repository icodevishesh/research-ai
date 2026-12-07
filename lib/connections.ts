import type {
  ConnectionResponse,
  JobState,
  MediaType,
  Platform,
  PostResponse,
  Relationship,
  TranscriptMethod,
  TranscriptStatus,
} from "@/lib/api";

export const PLATFORM_LABEL: Record<Platform, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
};

// Dot colours stay inside the brand palette.
export const PLATFORM_DOT: Record<Platform, string> = {
  youtube: "bg-brand",
  instagram: "bg-brand-light",
};

export const RELATIONSHIP_LABEL: Record<Relationship, string> = {
  own: "Your profile",
  competitor: "Competitor",
};

/** Best name to show for a profile. Falls back to the dedup locator. */
export function connectionName(c: ConnectionResponse): string {
  if (c.display_handle) return c.display_handle;
  if (c.locator_type === "channel_id") return c.normalized_locator;
  return `@${c.normalized_locator}`;
}

// Friendly labels for the profile-level metric keys we expect to see.
const METRIC_LABELS: Record<string, string> = {
  youtube_subscribers: "Subscribers",
  youtube_views: "Total views",
  youtube_videos: "Videos",
  instagram_followers: "Followers",
  instagram_following: "Following",
  instagram_posts: "Posts",
};

/** Turn a metric key like `youtube_subscribers` into a readable label. */
export function metricLabel(key: string): string {
  if (METRIC_LABELS[key]) return METRIC_LABELS[key];
  const stripped = key.replace(/^(youtube|instagram)_/, "");
  return stripped.charAt(0).toUpperCase() + stripped.slice(1).replace(/_/g, " ");
}

const nf = new Intl.NumberFormat("en");

/** Format an available metric value. Zero is a real value, so it's kept. */
export function formatMetricValue(value: number): string {
  return nf.format(value);
}

export const MEDIA_TYPE_LABEL: Record<MediaType, string> = {
  image: "Image",
  carousel: "Carousel",
  video: "Video",
  short: "Short",
  reel: "Reel",
  unknown: "Post",
};

/**
 * How to present a post's publish date, respecting `published_precision` — an
 * approximate date must never be shown as exact. Returns plain-text `published_text`
 * for approximate/unknown (it's untrusted, so callers render it as text).
 */
export function postPublishedLabel(post: PostResponse): string | null {
  switch (post.published_precision) {
    case "exact":
      return post.published_at
        ? new Date(post.published_at).toLocaleDateString("en", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : null;
    case "date":
      return post.published_on
        ? new Date(`${post.published_on}T00:00:00`).toLocaleDateString("en", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : null;
    case "approximate":
    case "unknown":
    default:
      return post.published_text;
  }
}

/** User-facing label for a refresh job state. */
export const JOB_STATE_LABEL: Record<JobState, string> = {
  queued: "Queued",
  running: "Refreshing",
  needs_attention: "Being reviewed",
  succeeded: "Up to date",
  partial: "Partly refreshed",
  failed: "Refresh failed",
  cancelled: "Cancelled",
};

export const TRANSCRIPT_STATUS_LABEL: Record<TranscriptStatus, string> = {
  available: "Available",
  pending: "Being generated…",
  missing: "No transcript found",
  no_speech: "No speech detected",
  no_captions: "No captions",
  too_long: "Too long to transcribe",
  failed: "Transcription failed",
  not_requested: "Not requested yet",
};

export const TRANSCRIPT_METHOD_LABEL: Record<TranscriptMethod, string> = {
  captions: "Captions",
  auto_captions: "Auto captions",
  speech_to_text: "Speech-to-text",
};
