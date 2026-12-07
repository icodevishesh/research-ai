// Thin client for the Creator Intelligence API.
//
// The browser calls the API directly. Per the API docs this works only from
// http://localhost:3000, with no cookies — so we never send credentials, and
// the session token is passed as an Authorization header the caller supplies.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://192.168.1.10:8000";

export interface ErrorDetail {
  location: (string | number)[];
  message: string;
  type: string;
}

/** A typed error carrying the API's `error.code`, which is what we branch on. */
export class ApiError extends Error {
  code: string;
  status: number;
  details: ErrorDetail[];
  requestId: string | null;
  retryAfter: number | null;

  constructor(
    status: number,
    code: string,
    message: string,
    details: ErrorDetail[] = [],
    requestId: string | null = null,
    retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }

  /** Field name -> message, for `validation_error` responses. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details) {
      const field = String(d.location[d.location.length - 1] ?? "");
      if (field && !(field in out)) out[field] = d.message;
    }
    return out;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  /** Extra headers, e.g. Idempotency-Key. */
  headers?: Record<string, string>;
}

/**
 * Call the API and return parsed JSON (or `null` for 204). Any non-2xx
 * response is thrown as an {@link ApiError} built from the `ErrorResponse` body.
 */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, token, headers = {} }: RequestOptions = {},
): Promise<T> {
  const finalHeaders: Record<string, string> = { ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (token) finalHeaders["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      // No cookies — the API does not use them.
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Could not reach the server. Is the API running on " + API_BASE + "?",
    );
  }

  const requestId = res.headers.get("X-Request-ID");
  const retryAfterHeader = res.headers.get("Retry-After");
  const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : null;

  if (res.status === 204) return null as T;

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const err = (payload as { error?: Partial<ErrorDetail> & Record<string, unknown> })?.error as
      | { code?: string; message?: string; details?: ErrorDetail[] }
      | undefined;
    throw new ApiError(
      res.status,
      err?.code ?? "unknown_error",
      err?.message ?? "Something went wrong.",
      err?.details ?? [],
      requestId,
      retryAfter,
    );
  }

  return payload as T;
}

// ---- Typed request/response shapes (subset of the OpenAPI schema) ----

export interface UserResponse {
  id: string;
  email: string;
  created_at: string;
  must_change_password: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  expires_at: string;
  must_change_password: boolean;
}

// ---- Connections & metrics ----

export type Platform = "youtube" | "instagram";
export type Relationship = "own" | "competitor";
export type LocatorType =
  | "handle"
  | "channel_id"
  | "custom_name"
  | "legacy_username"
  | "username";
export type IdentityStatus = "pending" | "handle_only" | "resolved";
export type MetricStatus = "available" | "hidden" | "missing" | "unsupported" | "invalid";
export type DataSource = "fake" | "apify";

export interface InitialSyncResponse {
  status: "queued" | "not_queued";
  job_id: string | null;
  /** e.g. collection_disabled, collection_budget_reached, sync_in_progress, collect_on_save_off. */
  reason: string | null;
}

export interface ConnectionResponse {
  id: string;
  platform: Platform;
  locator_type: LocatorType;
  /** Dedup key (lowercased). Use display_handle for display. */
  normalized_locator: string;
  /** Name to show. Null for channel-ID links. */
  display_handle: string | null;
  relationship: Relationship;
  /** Always "not_verified" — never present the profile as verified or owned. */
  ownership_status: "not_verified";
  identity_status: IdentityStatus;
  created_at: string;
  /** Only on the add response. */
  initial_sync?: InitialSyncResponse | null;
}

export interface ConnectionListResponse {
  items: ConnectionResponse[];
  next_cursor: string | null;
}

export interface MetricResponse {
  key: string;
  unit: string;
  status: MetricStatus;
  /**
   * Null unless status is `available`; zero is valid. The API allows values up
   * to int64, which can exceed JS's safe integer range. For the profile-level
   * values shown here (subscribers/followers/post counts) this is well within
   * range, so we read it as a number.
   */
  value: number | null;
  collected_at: string;
  data_source: DataSource;
  is_sample_data: boolean;
  field_verified: boolean;
  job_id: string;
}

export interface MetricListResponse {
  items: MetricResponse[];
  next_cursor: string | null;
}

export type JobKind = "refresh" | "transcript" | "profile_details";
export type JobState =
  | "queued"
  | "running"
  | "needs_attention"
  | "succeeded"
  | "partial"
  | "failed"
  | "cancelled";
export type MediaType = "image" | "carousel" | "video" | "short" | "reel" | "unknown";
export type DatePrecision = "exact" | "date" | "approximate" | "unknown";
export type TranscriptStatus =
  | "available"
  | "no_speech"
  | "no_captions"
  | "too_long"
  | "failed"
  | "pending"
  | "missing"
  | "not_requested";

/** States with no further polling needed. */
export const FINAL_JOB_STATES: JobState[] = [
  "succeeded",
  "partial",
  "failed",
  "cancelled",
];

export interface SyncJobResponse {
  id: string;
  connection_id: string;
  kind: JobKind;
  status: JobState;
  error_code: string | null;
  data_source: DataSource;
  is_sample_data: boolean;
  requested_at: string;
  published_after: string | null;
  started_at: string | null;
  completed_at: string | null;
  imported_count: number;
  rejected_count: number;
  limit_reached: boolean;
}

export interface PostResponse {
  id: string;
  connection_id: string;
  media_type: MediaType;
  /** Untrusted — render as plain text, never HTML. Null for Instagram. */
  title: string | null;
  /** Untrusted — render as plain text, never HTML. */
  caption: string | null;
  text_shortened: boolean;
  /** Server-built link; always null for sample data. */
  permalink: string | null;
  published_precision: DatePrecision;
  published_at: string | null;
  published_on: string | null;
  /** Untrusted source date text — render as plain text. */
  published_text: string | null;
  first_collected_at: string;
  last_collected_at: string;
  data_source: DataSource;
  is_sample_data: boolean;
  latest_metrics: MetricResponse[];
  transcript_status: TranscriptStatus | null;
}

export interface PostListResponse {
  items: PostResponse[];
  next_cursor: string | null;
}

export type TranscriptMethod = "captions" | "auto_captions" | "speech_to_text";

export interface TranscriptResponse {
  post_id: string;
  /** Null if the post can't have a transcript. Only `available` has text. */
  status: TranscriptStatus | null;
  method: TranscriptMethod | null;
  /** Language code (`en`, `hi`, `mixed`) or null. */
  language: string | null;
  /** Untrusted — plain text only. Null for competitor profiles and non-`available` statuses. */
  text: string | null;
  text_length: number;
  text_shortened: boolean;
  /** `competitor_content` when text exists but is withheld (competitor profile). */
  text_hidden_reason: "competitor_content" | null;
  collected_at: string | null;
  job_id: string | null;
  data_source: DataSource;
  is_sample_data: boolean;
}

// ---- Comparisons ----

export type ComparisonLabel = "ahead" | "behind" | "similar";

/** A median plus how much data backs it. Null value = no data (never zero). */
export interface MeasureResponse {
  value: number | null;
  sample_size: number;
  missing: number;
  /** True below 5 posts for a profile, or 2 profiles for a group. */
  low_confidence: boolean;
}

export interface ComparisonMetricResponse {
  /** median_views, median_likes, median_comments, interaction_rate, views_per_1k_audience, engagements_per_1k_audience. */
  metric: string;
  /** Post format (video, reel, …) or null for the overall measure. */
  format: string | null;
  /** True when the platform doesn't provide this metric (distinct from null value). */
  unsupported: boolean;
  measure: MeasureResponse;
}

export interface GroupsResponse {
  own: ComparisonMetricResponse[];
  competitor: ComparisonMetricResponse[];
}

export interface ComparisonEntryResponse {
  metric: string;
  format: string | null;
  own: MeasureResponse;
  competitor: MeasureResponse;
  /** How much higher (+) or lower the own group is, in percent. */
  difference_percent: number | null;
  /** Null when either side has no value. */
  label: ComparisonLabel | null;
  low_confidence: boolean;
}

export interface TimeSlotResponse {
  /** A day such as `monday`, or a UTC hour such as `18`. */
  slot: string;
  posts: number;
  median_views: number | null;
}

export interface HashtagResponse {
  /** Untrusted text without the `#`; render as plain text. */
  tag: string;
  posts: number;
  median_views: number | null;
}

export interface TopPostResponse {
  post_id: string;
  media_type: string;
  views: number;
  published_at: string | null;
  published_on: string | null;
}

export interface ProfileComparisonResponse {
  connection_id: string;
  display_handle: string | null;
  relationship: Relationship;
  post_count: number;
  /** Posts with approximate/unknown dates, left out of the metrics. */
  undated_count: number;
  oldest_collected_at: string | null;
  newest_collected_at: string | null;
  posts_per_week: number;
  /** Share of posts in each format, keyed by format name. */
  format_mix: Record<string, number>;
  metrics: ComparisonMetricResponse[];
  audience_growth: MeasureResponse | null;
  audience_growth_percent: number | null;
  posting_days: TimeSlotResponse[];
  /** UTC hours; only posts with exact times. */
  posting_hours: TimeSlotResponse[];
  hashtags: HashtagResponse[];
  top_posts: TopPostResponse[];
}

export interface ComparisonResponse {
  rules_version: string;
  platform: Platform;
  window_start: string;
  window_end: string;
  data_source: DataSource | null;
  is_sample_data: boolean;
  profiles: ProfileComparisonResponse[];
  groups: GroupsResponse;
  /** Where own profiles are ahead/behind/similar to competitors. */
  comparison: ComparisonEntryResponse[];
  /** `no_own_profiles` or `no_competitor_profiles` when there's nothing to compare. */
  comparison_reason: string | null;
}

export const comparisonsApi = {
  get: (
    token: string,
    opts: { platform: Platform; windowDays?: number; connectionIds?: string[] },
  ) => {
    const sp = new URLSearchParams();
    sp.set("platform", opts.platform);
    if (opts.windowDays) sp.set("window_days", String(opts.windowDays));
    // connection_ids repeats once per id.
    for (const id of opts.connectionIds ?? []) sp.append("connection_ids", id);
    return apiFetch<ComparisonResponse>(`/api/v1/comparisons?${sp.toString()}`, {
      token,
    });
  },
};

/** Send either platform + username, or profile_url — never both. */
export interface AddConnectionInput {
  relationship?: Relationship;
  platform?: Platform | null;
  username?: string | null;
  profile_url?: string | null;
}

function qs(
  params: Record<string, string | number | null | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const connectionsApi = {
  add: (token: string, body: AddConnectionInput) =>
    apiFetch<ConnectionResponse>("/api/v1/connections", {
      method: "POST",
      token,
      body,
    }),

  list: (
    token: string,
    opts: { relationship?: Relationship; limit?: number; cursor?: string | null } = {},
  ) =>
    apiFetch<ConnectionListResponse>(
      `/api/v1/connections${qs({
        relationship: opts.relationship,
        limit: opts.limit,
        cursor: opts.cursor,
      })}`,
      { token },
    ),

  get: (token: string, id: string) =>
    apiFetch<ConnectionResponse>(`/api/v1/connections/${id}`, { token }),

  updateRelationship: (token: string, id: string, relationship: Relationship) =>
    apiFetch<ConnectionResponse>(`/api/v1/connections/${id}`, {
      method: "PATCH",
      token,
      body: { relationship },
    }),

  /** Hide/soft-delete a profile and its data (records are kept server-side). */
  remove: (token: string, id: string) =>
    apiFetch<null>(`/api/v1/connections/${id}`, { method: "DELETE", token }),

  metrics: (
    token: string,
    id: string,
    opts: { metric?: string; limit?: number; cursor?: string | null } = {},
  ) =>
    apiFetch<MetricListResponse>(
      `/api/v1/connections/${id}/metrics${qs({
        metric: opts.metric,
        limit: opts.limit,
        cursor: opts.cursor,
      })}`,
      { token },
    ),

  /**
   * Request a refresh. Send a fresh Idempotency-Key per user-initiated refresh;
   * replay the same key to retry an ambiguous failure (returns the same job).
   * No request body is sent, per the API.
   */
  sync: (token: string, id: string, idempotencyKey: string) =>
    apiFetch<SyncJobResponse>(`/api/v1/connections/${id}/sync`, {
      method: "POST",
      token,
      headers: { "Idempotency-Key": idempotencyKey },
    }),

  syncJob: (token: string, jobId: string) =>
    apiFetch<SyncJobResponse>(`/api/v1/sync-jobs/${jobId}`, { token }),

  posts: (
    token: string,
    id: string,
    opts: { limit?: number; cursor?: string | null } = {},
  ) =>
    apiFetch<PostListResponse>(
      `/api/v1/connections/${id}/posts${qs({ limit: opts.limit, cursor: opts.cursor })}`,
      { token },
    ),

  postMetrics: (
    token: string,
    postId: string,
    opts: { metric?: string; limit?: number; cursor?: string | null } = {},
  ) =>
    apiFetch<MetricListResponse>(
      `/api/v1/posts/${postId}/metrics${qs({
        metric: opts.metric,
        limit: opts.limit,
        cursor: opts.cursor,
      })}`,
      { token },
    ),

  transcript: (token: string, postId: string) =>
    apiFetch<TranscriptResponse>(`/api/v1/posts/${postId}/transcript`, { token }),
};

// ---- Auth-related endpoints ----
export const authApi = {
  register: (email: string, password: string) =>
    apiFetch<UserResponse>("/api/v1/auth/register", {
      method: "POST",
      body: { email, password },
    }),

  login: (email: string, password: string) =>
    apiFetch<LoginResponse>("/api/v1/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  logout: (token: string) =>
    apiFetch<null>("/api/v1/auth/logout", { method: "POST", token }),

  logoutAll: (token: string) =>
    apiFetch<null>("/api/v1/auth/logout-all", { method: "POST", token }),

  changePassword: (token: string, current_password: string, new_password: string) =>
    apiFetch<null>("/api/v1/auth/change-password", {
      method: "POST",
      token,
      body: { current_password, new_password },
    }),

  me: (token: string) =>
    apiFetch<UserResponse>("/api/v1/users/me", { token }),
};
