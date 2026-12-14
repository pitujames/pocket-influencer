"use server";
import {and,eq,sql} from "drizzle-orm";
import {createHash} from "node:crypto";
import {generateObject} from "ai";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {aiConnections,channels,jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {createUserModel} from "@/ai/model";
import {isAIProvider} from "@/ai/providers";
import {decryptSecret} from "@/lib/crypto";
import {withGenerationLease} from "@/data/generation-lease";
import {matchesDNARevision} from "@/domain/dna-revision";
import {hookBundleSchema,hookInputSchema,hookPrompt,inspectHookBundle,type HookBundle,type HookInput} from "@/domain/hook-studio";

type Result={ok:true;id:string;bundle:HookBundle}|{ok:false;error:string};
const base=z.object({input:hookInputSchema,requestId:z.string().uuid(),dnaUpdatedAt:z.string().datetime({offset:true})});
const saveSchema=base.extend({bundle:hookBundleSchema,selected:z.number().int().min(0).max(2).default(0)});
const generateSchema=base.extend({costApproved:z.literal(true)});
async function owner(){if(!databaseConfigured)return null;const user=await currentUser();if(!user)return null;const[channel]=await db.select().from(channels).where(eq(channels.userId,user.id)).limit(1);return channel?{user,channel}:null;}
const fingerprint=(input:HookInput)=>createHash("sha256").update(JSON.stringify(input)).digest("hex");
function canonical(value:unknown):unknown{return Array.isArray(value)?value.map(canonical):value!==null&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,canonical(item)])):value;}
const contentFingerprint=(bundle:HookBundle,selected:number)=>createHash("sha256").update(JSON.stringify(canonical({bundle,selected}))).digest("hex");

export async function saveHookDraftAction(input:unknown):Promise<Result>{
  const parsed=saveSchema.safeParse(input);if(!parsed.success)return{ok:false,error:parsed.error.issues[0]?.message??"Check your hook draft."};
  const issues=inspectHookBundle(parsed.data.bundle,parsed.data.input);if(issues.length)return{ok:false,error:issues.join(" ")};
  try{const owned=await owner();if(!owned)return{ok:false,error:"Sign in and save your Channel DNA first."};
    if(owned.channel.updatedAt.toISOString()!==parsed.data.dnaUpdatedAt)return{ok:false,error:"Your Channel DNA changed. Reopen Hook Builder before saving."};
    const key=`hook-import:${owned.user.id}:${parsed.data.requestId}`,hash=fingerprint(parsed.data.input);
    return await db.transaction(async tx=>{
      const[channel]=await tx.select({updatedAt:channels.updatedAt}).from(channels).where(and(eq(channels.id,owned.channel.id),eq(channels.userId,owned.user.id))).for("update");
      if(!channel||channel.updatedAt.getTime()!==owned.channel.updatedAt.getTime())return{ok:false as const,error:"Your Channel DNA changed. Reopen Hook Builder before saving."};
      const contentHash=contentFingerprint(parsed.data.bundle,parsed.data.selected);
      const[row]=await tx.insert(jobs).values({type:"hook_studio",status:"completed",idempotencyKey:key,input:{userId:owned.user.id,channelId:owned.channel.id,dnaUpdatedAt:channel.updatedAt.toISOString(),creative:parsed.data.input,fingerprint:hash,contentHash,origin:"creator_import"},output:{bundle:parsed.data.bundle,selected:parsed.data.selected}}).onConflictDoNothing({target:jobs.idempotencyKey}).returning({id:jobs.id,output:jobs.output});
      if(row){revalidatePath("/hooks");return{ok:true as const,id:row.id,bundle:parsed.data.bundle};}
      const[existing]=await tx.select().from(jobs).where(and(eq(jobs.idempotencyKey,key),sql`${jobs.input}->>'userId' = ${owned.user.id}`,sql`${jobs.input}->>'channelId' = ${owned.channel.id}`)).limit(1);
      if(existing?.input.fingerprint!==hash||existing.input.contentHash!==contentHash)return{ok:false as const,error:"This save request belongs to another draft. Refresh before saving your changes."};
      return{ok:true as const,id:existing.id,bundle:parsed.data.bundle};
    });
  }catch{return{ok:false,error:"Save could not be confirmed. Keep this draft and retry the same save before changing it."};}
}

export async function generateHookDraftAction(input:unknown):Promise<Result>{
  const parsed=generateSchema.safeParse(input);if(!parsed.success)return{ok:false,error:"Check your idea and approve the single API request before generating."};
  try{const owned=await owner();if(!owned)return{ok:false,error:"Sign in and save your Channel DNA first."};
    if(owned.channel.updatedAt.toISOString()!==parsed.data.dnaUpdatedAt)return{ok:false,error:"Your Channel DNA changed. Reopen Hook Builder before generating."};
    return await withGenerationLease<Result>({userId:owned.user.id,scope:`channel:${owned.channel.id}`,task:"hook_studio"},async()=>{
      const key=`hook-generate:${owned.user.id}:${parsed.data.requestId}`,hash=fingerprint(parsed.data.input);
      const[existing]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
      if(existing){const saved=hookBundleSchema.safeParse(existing.output?.bundle);if(existing.input.fingerprint===hash&&existing.input.channelId===owned.channel.id&&existing.status==="completed"&&saved.success)return{ok:true,id:existing.id,bundle:saved.data};return{ok:false,error:"This request already started or did not complete. No second model call was made. Check saved drafts before starting a new request."};}
      const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,owned.user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
      if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect your AI provider, or use the prepared task in your own assistant."};
      const[claim]=await db.insert(jobs).values({type:"hook_studio",status:"processing",idempotencyKey:key,input:{userId:owned.user.id,channelId:owned.channel.id,dnaUpdatedAt:owned.channel.updatedAt.toISOString(),creative:parsed.data.input,fingerprint:hash,origin:"configured_api"}}).onConflictDoNothing({target:jobs.idempotencyKey}).returning({id:jobs.id});
      if(!claim)return{ok:false,error:"This request is already claimed. No second model call was made."};
      try{
        const result=await generateObject({model:createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model),schema:hookBundleSchema,maxRetries:0,maxOutputTokens:7500,abortSignal:AbortSignal.timeout(75_000),prompt:hookPrompt(parsed.data.input,owned.channel.dna)});
        const issues=inspectHookBundle(result.object,parsed.data.input);if(issues.length)throw new Error("quality_review");
        const[channel]=await db.select({updatedAt:channels.updatedAt}).from(channels).where(eq(channels.id,owned.channel.id)).limit(1);
        if(!channel||!matchesDNARevision({dnaUpdatedAt:owned.channel.updatedAt.toISOString(),generatedAt:new Date().toISOString()},channel.updatedAt))throw new Error("dna_changed");
        await db.update(jobs).set({status:"completed",output:{bundle:result.object,selected:0},updatedAt:new Date()}).where(eq(jobs.id,claim.id));revalidatePath("/hooks");return{ok:true,id:claim.id,bundle:result.object};
      }catch{await db.update(jobs).set({status:"failed",error:"Hook draft did not complete or pass review. No automatic retry was made.",updatedAt:new Date()}).where(eq(jobs.id,claim.id));return{ok:false,error:"The draft did not complete or pass its timing/fact review. No automatic retry was made. Your idea is still here; check provider quota and saved drafts before a new request."};}
    });
  }catch{return{ok:false,error:"Your request could not be confirmed. Check saved drafts before starting another generation."};}
}
