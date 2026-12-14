import "server-only";
import { and,eq,sql } from "drizzle-orm";
import { db } from "@/db/client";
import { accounts } from "@/db/schema";

const activeRefreshes = new Map<string, Promise<{ accessToken?: string; scope: string; hasYouTube: boolean }>>();

export async function googleConnection(userId: string) {
  const [account] = await db.select().from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.providerId, "google"))).limit(1);
  if (!account) return null;
  // Only this deployed reader writes the new format, avoiding a pre-deploy migration
  // that would break the old production reader. The update is protected from refresh races.
  await db.update(accounts).set({accessToken:account.accessToken,refreshToken:account.refreshToken,idToken:account.idToken})
    .where(and(eq(accounts.id,account.id),eq(accounts.updatedAt,account.updatedAt),
      sql`((access_token is not null and access_token not like 'ccenc:v1:%') or (refresh_token is not null and refresh_token not like 'ccenc:v1:%') or (id_token is not null and id_token not like 'ccenc:v1:%'))`));
  const hasYouTube = Boolean(account.scope?.includes("youtube"));
  if (account.accessToken && (!account.accessTokenExpiresAt || account.accessTokenExpiresAt.getTime() > Date.now() + 60_000)) {
    return { accessToken: account.accessToken, scope: account.scope ?? "", hasYouTube };
  }
  if (!account.refreshToken || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return { accessToken: undefined, scope: account.scope ?? "", hasYouTube };
  }

  const inFlight = activeRefreshes.get(userId);
  if (inFlight) return inFlight;

  const refreshPromise = (async () => {
    try {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!,
          client_secret: process.env.GOOGLE_CLIENT_SECRET!,
          grant_type: "refresh_token",
          refresh_token: account.refreshToken!,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return { accessToken: undefined, scope: account.scope ?? "", hasYouTube };
      const data = await response.json() as { access_token?: string; expires_in?: number; scope?: string };
      if (!data.access_token) return { accessToken: undefined, scope: account.scope ?? "", hasYouTube };
      const scope = data.scope ?? account.scope ?? "";
      await db.update(accounts).set({
        accessToken: data.access_token,
        accessTokenExpiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000),
        scope,
        updatedAt: new Date(),
      }).where(eq(accounts.id, account.id));
      return { accessToken: data.access_token, scope, hasYouTube: scope.includes("youtube") };
    } catch {
      return { accessToken: undefined, scope: account.scope ?? "", hasYouTube };
    } finally {
      activeRefreshes.delete(userId);
    }
  })();

  activeRefreshes.set(userId, refreshPromise);
  return refreshPromise;
}

