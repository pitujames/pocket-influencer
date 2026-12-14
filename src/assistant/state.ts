import "server-only";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { aiConnections, channels, jobs } from "@/db/schema";
import { ASSISTANT_SCOPES, CONNECTION_DAYS } from "./contracts";

// Typed, completed control records reuse the existing durable jobs ledger.
// No migration, plaintext bearer, model prompt or production secret is stored.
const settingsKey = (userId: string) => `assistant-settings:${userId}`;
const grantKey = (id: string) => `assistant-connection:${id}`;
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");
export async function subscriptionMode(userId: string, reader:Pick<typeof db,"select">=db) {
  const [row] = await reader.select({ output: jobs.output }).from(jobs).where(and(eq(jobs.type, "assistant_settings"), eq(jobs.idempotencyKey, settingsKey(userId)))).limit(1);
  return row?.output?.mode === "subscription";
}
export async function listAssistantConnections(userId: string) {
  const rows = await db.select({ id: jobs.id, input: jobs.input, output: jobs.output, createdAt: jobs.createdAt }).from(jobs)
    .where(and(eq(jobs.type, "assistant_connection"), sql`${jobs.input}->>'userId' = ${userId}`)).orderBy(desc(jobs.createdAt)).limit(20);
  return rows.map(row => ({ id: row.id, label: String(row.input.label), channelId: String(row.input.channelId),
    expiresAt: String(row.output?.expiresAt), revoked: Boolean(row.output?.revokedAt), createdAt: row.createdAt.toISOString() }));
}
export async function createAssistantConnection(userId: string, input: { label: string; channelId: string }) {
  const id = randomUUID(), token = `cc_assistant_${id}.${randomBytes(32).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + CONNECTION_DAYS * 86_400_000).toISOString();
  await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${userId}`}, 0))`);
    const [channel] = await tx.select({ id: channels.id }).from(channels).where(and(eq(channels.id, input.channelId), eq(channels.userId, userId))).limit(1);
    if (!channel) throw new Error("Choose a channel in your own workspace.");
    const active = await tx.select({ id: jobs.id }).from(jobs).where(and(eq(jobs.type, "assistant_connection"), sql`${jobs.input}->>'userId' = ${userId}`,
      sql`${jobs.output}->>'revokedAt' IS NULL`, sql`(${jobs.output}->>'expiresAt')::timestamptz > now()`));
    if (active.length >= 3) throw new Error("Revoke an old connection first. Maximum three active connections.");
    const working = await tx.select({ id: jobs.id }).from(jobs).where(and(inArray(jobs.type, ["ai_generation","brain_test"]), inArray(jobs.status, ["processing","started"]), sql`${jobs.input}->>'userId' = ${userId}`, sql`${jobs.updatedAt} > now() - interval '6 minutes'`));
    if (working.length) throw new Error("An API generation is already running. Wait for it to finish before switching modes.");
    await tx.insert(jobs).values({ id, type: "assistant_connection", status: "completed", idempotencyKey: grantKey(id),
      input: { userId, channelId: input.channelId, label: input.label, scopes: [...ASSISTANT_SCOPES] },
      output: { tokenHash: tokenDigest(token), expiresAt }, updatedAt: new Date() });
    await tx.insert(jobs).values({ type: "assistant_settings", status: "completed", idempotencyKey: settingsKey(userId), input: { userId }, output: { mode: "subscription", entitlement: "private_pilot", pricing: "undecided" } })
      .onConflictDoUpdate({ target: jobs.idempotencyKey, set: { output: { mode: "subscription", entitlement: "private_pilot", pricing: "undecided" }, updatedAt: new Date() } });
    // Existing API keys remain encrypted and saved, but cannot run in this mode.
    await tx.update(aiConnections).set({ primary: false }).where(eq(aiConnections.userId, userId));
  });
  return { token, expiresAt, scopes: [...ASSISTANT_SCOPES] };
}
export async function revokeAssistantConnection(userId: string, id: string) {
  const [row] = await db.select().from(jobs).where(and(eq(jobs.id, id), eq(jobs.type, "assistant_connection"), sql`${jobs.input}->>'userId' = ${userId}`)).limit(1);
  if (!row) return false;
  await db.update(jobs).set({ output: { ...row.output, revokedAt: new Date().toISOString() }, updatedAt: new Date() }).where(and(eq(jobs.id, id), eq(jobs.type, "assistant_connection")));
  return true;
}
export async function returnToApiMode(userId:string){
  await db.transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${userId}`},0))`);
    await tx.update(jobs).set({output:{mode:"api"},updatedAt:new Date()}).where(eq(jobs.idempotencyKey,settingsKey(userId)));
    const rows=await tx.select().from(jobs).where(and(eq(jobs.type,"assistant_connection"),sql`${jobs.input}->>'userId' = ${userId}`));
    for(const row of rows)await tx.update(jobs).set({output:{...row.output,revokedAt:new Date().toISOString()},updatedAt:new Date()}).where(eq(jobs.id,row.id));
    // Explicitly returning to API mode does not reactivate any key or make a call.
  });
}
export async function allowAssistantRequest(identity:AssistantIdentity){
  const minute=Math.floor(Date.now()/60_000);
  const [row]=await db.insert(jobs).values({type:"assistant_usage",status:"completed",idempotencyKey:`assistant-usage:${identity.connectionId}:${minute}`,input:{userId:identity.userId,connectionId:identity.connectionId},attempts:1})
    .onConflictDoUpdate({target:jobs.idempotencyKey,set:{attempts:sql`${jobs.attempts}+1`,updatedAt:new Date()},setWhere:sql`${jobs.attempts}<60`}).returning({id:jobs.id});
  return Boolean(row);
}
export type AssistantIdentity = { userId: string; channelId: string; connectionId: string; expiresAt: string };
export async function assistantIdentity(token: string): Promise<AssistantIdentity | null> {
  const match = /^cc_assistant_([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return null;
  const [row] = await db.select({ id: jobs.id, input: jobs.input, output: jobs.output }).from(jobs)
    .where(and(eq(jobs.type, "assistant_connection"), eq(jobs.idempotencyKey, grantKey(match[1])))).limit(1);
  if (!row || row.output?.revokedAt || typeof row.output?.expiresAt !== "string" || Date.parse(row.output.expiresAt) <= Date.now() || !Number.isFinite(Date.parse(row.output.expiresAt))) return null;
  if (typeof row.output.tokenHash !== "string" || !/^[a-f0-9]{64}$/.test(row.output.tokenHash)) return null;
  if (!timingSafeEqual(Buffer.from(row.output.tokenHash, "hex"), Buffer.from(tokenDigest(token), "hex"))) return null;
  if (!Array.isArray(row.input.scopes) || !ASSISTANT_SCOPES.every(scope => row.input.scopes instanceof Array && row.input.scopes.includes(scope))) return null;
  const userId = String(row.input.userId), channelId = String(row.input.channelId);
  const [channel] = await db.select({ id: channels.id }).from(channels).where(and(eq(channels.id, channelId), eq(channels.userId, userId))).limit(1);
  if (!channel || !await subscriptionMode(userId)) return null;
  return { userId, channelId, connectionId: row.id, expiresAt: row.output.expiresAt };
}
