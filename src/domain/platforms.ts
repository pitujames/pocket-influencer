export const CONTENT_PLATFORMS = ["youtube", "instagram", "facebook", "threads", "pinterest", "snapchat"] as const;
export const PLATFORMS = [...CONTENT_PLATFORMS, "x"] as const;
export type Platform = (typeof PLATFORMS)[number];
export type ContentPlatform = (typeof CONTENT_PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {
  youtube: "YouTube", instagram: "Instagram", facebook: "Facebook",
  threads: "Threads", pinterest: "Pinterest", snapchat: "Snapchat", x: "X",
};
