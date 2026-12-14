import "server-only";
import { desc,eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { channels,radarRuns } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
export async function loadFoundation(){if(!databaseConfigured)return null;const user=await currentUser();if(!user)return null;const[channel]=await db.select({id:channels.id,dna:channels.dna}).from(channels).where(eq(channels.userId,user.id)).limit(1);if(!channel)return null;const[radar]=await db.select({id:radarRuns.id}).from(radarRuns).where(eq(radarRuns.channelId,channel.id)).orderBy(desc(radarRuns.createdAt)).limit(1);return{...channel,hasRadar:Boolean(radar)}}
