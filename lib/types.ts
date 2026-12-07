export type Platform = "instagram" | "x" | "youtube";

export type PostFormat =
  | "Reel"
  | "Carousel"
  | "Image"
  | "Thread"
  | "Post"
  | "Short"
  | "Video";

export interface Post {
  id: string;
  platform: Platform;
  title: string;
  format: PostFormat;
  topic: string;
  url: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementRate: number;
}

export interface Trend {
  id: string;
  topic: string;
  momentum: number;
  totalViews: number;
  platforms: Platform[];
  summary: string;
  hashtags: string[];
}

export interface Idea {
  id: string;
  title: string;
  hook: string;
  format: PostFormat;
  platform: Platform;
  effort: "Low" | "Medium" | "High";
  rationale: string;
  basedOn: string;
}

export interface Improvement {
  id: string;
  area: string;
  gap: string;
  action: string;
  impact: "High" | "Medium" | "Low";
}

export interface PlatformStat {
  platform: Platform;
  followers: number;
  avgViews: number;
  avgEngagement: number;
  postsPerWeek: number;
}

export interface Report {
  id: string;
  competitor: string;
  platforms: Platform[];
  generatedAt: string;
  source: "mock" | "apify";
  cached?: boolean;
  summary: string;
  stats: PlatformStat[];
  posts: Post[];
  trends: Trend[];
  ideas: Idea[];
  improvements: Improvement[];
}

export interface HistoryItem {
  key: string;
  competitor: string;
  platforms: Platform[];
  generatedAt: string;
}
