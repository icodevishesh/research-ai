import type { Platform } from "./types";

export const ALL_PLATFORMS: Platform[] = ["instagram", "x", "youtube"];

export const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  x: "X",
  youtube: "YouTube",
};

// dot colours stay inside the brand palette
export const PLATFORM_DOT: Record<Platform, string> = {
  instagram: "bg-brand-light",
  x: "bg-white",
  youtube: "bg-brand",
};
