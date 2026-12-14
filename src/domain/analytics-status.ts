export const advancedAnalyticsMessages={
 verified:"YouTube watch-time report received.",
 pending:"YouTube Analytics is accessible, but this video's watch-time report is not available yet. Basic metrics remain usable.",
 service_disabled:"YouTube watch-time analytics is blocked because the Analytics API is disabled in the original Google Cloud project. Basic views, likes and comments still work.",
 permission_missing:"YouTube watch-time analytics needs analytics permission on the connected Google account. Basic metrics remain usable.",
 unavailable:"YouTube watch-time analytics could not be confirmed. Basic metrics remain usable; unavailable retention is not zero.",
} as const;
export type AdvancedAnalyticsStatus=keyof typeof advancedAnalyticsMessages;
export function advancedAnalyticsMessage(value:unknown){return typeof value==="string"&&Object.hasOwn(advancedAnalyticsMessages,value)?advancedAnalyticsMessages[value as AdvancedAnalyticsStatus]:undefined;}
