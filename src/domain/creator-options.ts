import {z} from "zod";
export const CREATOR_PLATFORMS=["youtube","instagram","facebook","threads","x","pinterest"] as const;
export const creatorPlatformSchema=z.enum(CREATOR_PLATFORMS);
export const creatorFiltersSchema=z.object({location:z.string().trim().max(120).optional(),format:z.enum(["short","long","post"]).optional(),platforms:z.array(creatorPlatformSchema).min(1).max(6).refine(items=>new Set(items).size===items.length,"Choose each platform once.").optional()});
export type CreatorFilters=z.infer<typeof creatorFiltersSchema>;
export type CreatorPlatform=typeof CREATOR_PLATFORMS[number];
export type CreationMethod="pro"|"api"|"compare";
export const CREATION_METHODS=[{id:"pro",title:"My Pro",detail:"Gemini or Meta AI · you run it"},{id:"api",title:"My API",detail:"Use your configured API"},{id:"compare",title:"Compare both",detail:"Same request, choose the better answer"}] as const;
export function defaultCreatorLocation(dna:unknown){if(!dna||typeof dna!=="object")return "";const value=dna as {baseLocation?:unknown;regions?:unknown};return typeof value.baseLocation==="string"?value.baseLocation.slice(0,120):Array.isArray(value.regions)&&typeof value.regions[0]==="string"?value.regions[0].slice(0,120):"";}
