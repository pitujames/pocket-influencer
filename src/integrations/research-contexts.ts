import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { platformConnections } from "@/db/schema";
import {PLATFORMS,type Platform} from "@/domain/platforms";
import type { ResearchPlatform } from "@/research/types";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { googleConnection } from "./google";
import { refreshStoredToken, type OAuthPlatform, type StoredToken } from "./oauth";

export type ResearchSourceCredentials = { accessToken?: string; externalAccountId?: string };
export type ResearchContexts = Partial<Record<ResearchPlatform, ResearchSourceCredentials>>;

function decodeToken(encryptedTokens: string | null): StoredToken | null {
  if (!encryptedTokens) return null;
  try {
    const token = JSON.parse(decryptSecret(encryptedTokens)) as StoredToken;
    if (!token.accessToken) return null;
    return token;
  } catch {
    return null;
  }
}

export async function researchContexts(userId: string, channelId: string, selected?:ResearchPlatform[]): Promise<ResearchContexts> {
  const [google, rows] = await Promise.all([
    !selected||selected.includes("youtube")?googleConnection(userId):Promise.resolve(null),
    db.select().from(platformConnections).where(eq(platformConnections.channelId, channelId)),
  ]);
  const contexts: ResearchContexts = {};
  if (google?.hasYouTube && google.accessToken) contexts.youtube = { accessToken: google.accessToken };
  for (const row of rows) {
    // Storage and future connection kinds are not social OAuth providers.
    // In particular, an expired Drive token must never reach social refresh.
    if(row.platform==="youtube"||!PLATFORMS.includes(row.platform as Platform))continue;
    if(selected&&!selected.includes(row.platform as ResearchPlatform))continue;
    if (row.status !== "connected") continue;
    const platform = row.platform as Platform;
    let token = decodeToken(row.encryptedTokens);
    if (!token) continue;
    if (token.expiresAt && Date.parse(token.expiresAt) <= Date.now() + 60_000) {
      const refreshed = await refreshStoredToken(platform as OAuthPlatform, token);
      if (!refreshed) {
        await db.update(platformConnections).set({ status: "needs_attention" }).where(eq(platformConnections.id, row.id));
        continue;
      }
      token = refreshed;
      await db.update(platformConnections).set({ encryptedTokens: encryptSecret(JSON.stringify(token)), verifiedAt: new Date(), status: platform === "snapchat" ? "needs_attention" : "connected" }).where(eq(platformConnections.id, row.id));
    }
    contexts[platform] = {
      accessToken: token.accessToken,
      externalAccountId: row.externalAccountId ?? undefined,
    };
  }
  return contexts;
}
