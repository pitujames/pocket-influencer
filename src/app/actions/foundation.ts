"use server";
import { isDeepStrictEqual } from "node:util";
import { headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db, databaseConfigured } from "@/db/client";
import { channels } from "@/db/schema";
import { channelDNAError, channelDNASchema } from "@/domain/channel-dna";

export type FoundationResult = { ok: true; channelId: string } | { ok: false; error: string };
export async function saveFoundationAction(input: unknown): Promise<FoundationResult> {
  if (!databaseConfigured) return { ok: false, error: "Fresh database setup is not complete yet." };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return { ok: false, error: "Sign in with Google before saving your Channel DNA." };
  const parsed = channelDNASchema.safeParse(input);
  if (!parsed.success) { const issue=parsed.error.issues[0]; return { ok: false, error: channelDNAError(issue?.path ?? [], issue?.message) }; }
  try {
  const result = await db.transaction(async tx => {
  // Serialize first-time saves so two tabs cannot create different channel DNA.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`foundation:${session.user.id}`}, 0))`);
  const [existing] = await tx.select({ id: channels.id, dna: channels.dna }).from(channels).where(eq(channels.userId, session.user.id)).limit(1);
  if (existing) {
    // Saving an unchanged form must not invalidate research or spend another AI run.
    if (isDeepStrictEqual(existing.dna, parsed.data)) return {ok:true as const,channelId:existing.id};
    await tx.update(channels).set({ name: parsed.data.channelName, dna: parsed.data, updatedAt: new Date() }).where(eq(channels.id, existing.id));
    return { ok: true as const, channelId: existing.id };
  }
  const [created] = await tx.insert(channels).values({ userId: session.user.id, name: parsed.data.channelName, dna: parsed.data }).returning({ id: channels.id });
  if (!created) return { ok: false as const, error: "Channel DNA could not be saved." };
  return { ok: true as const, channelId: created.id };
  });
  revalidatePath("/", "layout");
  return result;
  } catch { return {ok:false,error:"Your DNA could not be saved. Your input is still here; please retry."}; }
}
