import type { ResearchSource } from "./types";
import { youtubeSource } from "./youtube";
import { facebookSource,instagramSource,pinterestSource,snapchatSource,threadsSource,xSource } from "./connected";
import { googlePlacesSource,googleTrendsSource,redditSource } from "./public";
import { gdeltSource,wikipediaSource } from "./open-web";

export const researchSources: ResearchSource[] = [
  youtubeSource,googlePlacesSource,gdeltSource,wikipediaSource,googleTrendsSource,redditSource,instagramSource,facebookSource,threadsSource,pinterestSource,snapchatSource,xSource,
];
