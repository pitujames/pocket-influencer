"use server";

import { headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { generateText } from "ai";
import { z } from "zod";
import { auth } from "@/auth";
import { AI_PROVIDERS, isAIProvider, verifyProviderKey } from "@/ai/providers";
import { db, databaseConfigured } from "@/db/client";
import { aiConnections, jobs } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { aiFailureMessage } from "@/ai/failures";
import { createUserModel } from "@/ai/model";
import {subscriptionMode} from "@/assistant/state";
import {ASSISTANT_MODE_MESSAGE} from "@/assistant/contracts";

const inputSchema = z.object({
  provider: z.string().min(1),
  apiKey: z.string().trim().min(12).max(500),
  model: z.string().max(120).optional(),
});

/** Switch an existing connection explicitly, without asking for its secret again. */
export async function useSavedBrainAction(input: unknown) {
  const parsed = z.object({provider:z.string(),model:z.string().trim().min(1).max(120).optional()}).safeParse(input);
  if (!parsed.success || !isAIProvider(parsed.data.provider)) return {ok:false as const,error:"Choose a saved provider."};
  if (!databaseConfigured) return {ok:false as const,error:"Workspace storage is unavailable."};
  const session = await auth.api.getSession({headers:await headers()});
  if (!session?.user.id) return {ok:false as const,error:"Sign in first."};
  if(await subscriptionMode(session.user.id))return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
  const provider = parsed.data.provider;
  try {
    const [saved] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId,session.user.id),eq(aiConnections.provider,provider),eq(aiConnections.status,"connected"))).limit(1);
    if (!saved) return {ok:false as const,error:"Save this provider's key first."};
    const checked = await verifyProviderKey(provider,decryptSecret(saved.encryptedKey),parsed.data.model ?? saved.model);
    if (!checked.ok) return checked;
    const result = await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${session.user.id}`}, 0))`);
      if(await subscriptionMode(session.user.id,tx))return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
      // A simultaneous key replacement must not be activated using an older test.
      const [current] = await tx.select().from(aiConnections).where(and(eq(aiConnections.id,saved.id),eq(aiConnections.userId,session.user.id))).limit(1);
      if (!current || current.encryptedKey !== saved.encryptedKey || current.model !== saved.model || current.status !== "connected") return {ok:false as const,error:"This connection changed in another tab. Refresh before selecting it."};
      await tx.update(aiConnections).set({primary:false}).where(eq(aiConnections.userId,session.user.id));
      await tx.update(aiConnections).set({primary:true,model:checked.model,verifiedAt:new Date()}).where(eq(aiConnections.id,saved.id));
      return {ok:true as const};
    });
    revalidatePath("/", "layout");
    return result;
  } catch { return {ok:false as const,error:"Could not select the saved connection. Refresh and check the active provider before retrying."}; }
}

export async function connectBrainAction(input: unknown) {
  if (!databaseConfigured)
    return { ok: false as const, error: "Database is not connected yet" };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id)
    return { ok: false as const, error: "Sign in with Google first" };

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success || !isAIProvider(parsed.data.provider))
    return { ok: false as const, error: "Invalid provider or API key format" };

  const provider = parsed.data.provider;
  const requestedModel = parsed.data.model?.trim() || AI_PROVIDERS[provider].defaultModel;
  if(await subscriptionMode(session.user.id))return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
  const checked = await verifyProviderKey(provider, parsed.data.apiKey, requestedModel);
  if (!checked.ok) return checked;

  const model = checked.model;
  const now = new Date();
  const encrypted = encryptSecret(parsed.data.apiKey);
  const hint = `••••${parsed.data.apiKey.slice(-4)}`;

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${session.user.id}`}, 0))`);
    if(await subscriptionMode(session.user.id,tx))throw new Error(ASSISTANT_MODE_MESSAGE);
    // Unset any existing primary connection
    await tx.update(aiConnections).set({ primary: false }).where(eq(aiConnections.userId, session.user.id));
    // Upsert the new connection as primary
    await tx
      .insert(aiConnections)
      .values({
        userId: session.user.id,
        provider,
        model,
        encryptedKey: encrypted,
        keyHint: hint,
        status: "connected",
        primary: true,
        verifiedAt: now,
      })
      .onConflictDoUpdate({
        target: [aiConnections.userId, aiConnections.provider],
        set: { model, encryptedKey: encrypted, keyHint: hint, status: "connected", primary: true, verifiedAt: now },
      });
  });

  revalidatePath("/", "layout");
  return { ok: true as const, provider, label: AI_PROVIDERS[provider].label, model, keyHint: hint };
}

/** Explicit, bounded test. Uses the saved key; never returns or logs it. */
export async function testBrainAction() {
  if (!databaseConfigured) return {ok:false as const,error:"Workspace storage is unavailable."};
  const session=await auth.api.getSession({headers:await headers()});
  if(!session?.user.id)return{ok:false as const,error:"Sign in first."};
  if(await subscriptionMode(session.user.id))return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
  const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,session.user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))return{ok:false as const,error:"Connect an AI provider first."};
  const attempt=await db.transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`brain:${session.user.id}`},0))`);
    if(await subscriptionMode(session.user.id,tx))return{blocked:true as const};
    const [claim]=await tx.insert(jobs).values({type:"brain_test",status:"started",idempotencyKey:`brain-test:${session.user.id}:${Math.floor(Date.now()/60_000)}`,input:{userId:session.user.id}}).onConflictDoNothing().returning({id:jobs.id});
    return{blocked:false as const,claim};
  });
  if(attempt.blocked)return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
  const {claim}=attempt;
  if(!claim)return{ok:false as const,error:"Please wait a minute before running another connection test."};
  try{
    if(await subscriptionMode(session.user.id))return{ok:false as const,error:ASSISTANT_MODE_MESSAGE};
    const result=await generateText({model:createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model),prompt:"Reply with the single word READY. This is a connection test.",maxOutputTokens:512,maxRetries:0,abortSignal:AbortSignal.timeout(20_000)});
    if(!result.text.trim())throw new Error("Empty test response");
    return{ok:true as const,message:"Generation works. Your provider returned a response. Creative quality is checked separately when you make an idea."};
  }catch(error){
    return{ok:false as const,error:aiFailureMessage(error)};
  }finally{await db.update(jobs).set({status:"completed",updatedAt:new Date()}).where(eq(jobs.id,claim.id));}
}
