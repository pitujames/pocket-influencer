import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import { accounts, channels, platformConnections } from "@/db/schema";
import { PLATFORMS } from "@/domain/platforms";
import { hasGoogleScope } from "@/domain/google-scopes";
import { currentUser } from "@/lib/current-user";
import {
  resolveHomeActiveProject,
  type HomeProjectSelection,
} from "@/data/home-query";

export type HomeActiveProject = HomeProjectSelection;

export type HomeConnectionAlert = {
  platform: string;
  label: string;
  message: string;
  href: string;
};

export async function loadHome(requestedProjectId?: string | null) {
  if (!databaseConfigured)
    return { user: null, channel: null, connections: 0, activeProject: null, connectionAlerts: [] };
  const user = await currentUser();
  if (!user)
    return { user: null, channel: null, connections: 0, activeProject: null, connectionAlerts: [] };
  const [channel] = await db
    .select()
    .from(channels)
    .where(eq(channels.userId, user.id))
    .orderBy(desc(channels.updatedAt))
    .limit(1);
  if (!channel)
    return { user, channel: null, connections: 0, activeProject: null, connectionAlerts: [] };

  // Home is navigation, not a provider sync: read permissions without refreshing tokens.
  const [connectionRows, google, activeProject] = await Promise.all([
    db
      .select({
        platform: platformConnections.platform,
        status: platformConnections.status,
      })
      .from(platformConnections)
      .where(eq(platformConnections.channelId, channel.id)),
    db
      .select({ scope: accounts.scope })
      .from(accounts)
      .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "google")))
      .limit(1),
    resolveHomeActiveProject(db, channel.id, requestedProjectId),
  ]);

  const youtube = [
    "youtube.readonly",
    "youtube.upload",
    "youtube.force-ssl",
  ].every((scope) =>
    hasGoogleScope(google[0]?.scope, `https://www.googleapis.com/auth/${scope}`)
  );

  const connectionAlerts: HomeConnectionAlert[] = [];
  if (google.length > 0 && !youtube) {
    connectionAlerts.push({
      platform: "youtube",
      label: "YouTube",
      message: "Connection expired ya upload/sync permissions missing hain — fresh sync ke liye reconnect karein.",
      href: "/accounts",
    });
  }
  for (const row of connectionRows) {
    if (row.status === "needs_attention") {
      connectionAlerts.push({
        platform: row.platform,
        label: row.platform.charAt(0).toUpperCase() + row.platform.slice(1),
        message: "Account connection ko attention chahiye.",
        href: "/accounts",
      });
    }
  }

  return {
    user,
    channel,
    connections: PLATFORMS.filter((platform) =>
      platform === "youtube"
        ? youtube
        : connectionRows.some(
            (row) => row.platform === platform && row.status === "connected"
          )
    ).length,
    activeProject,
    connectionAlerts,
  };
}
