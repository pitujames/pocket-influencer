import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {subscriptionMode} from "@/assistant/state";
import {hookBundleSchema,hookInputSchema,type SavedHook} from "@/domain/hook-studio";
import {matchesDNARevision} from "@/domain/dna-revision";

export async function loadHookStudio(draft?:string){
  if(!databaseConfigured)return null;
  const user=await currentUser();if(!user)return null;
  const[channel]=await db.select().from(channels).where(eq(channels.userId,user.id)).limit(1);if(!channel)return{hasChannel:false as const};
  const rows=await db.select().from(jobs).where(and(eq(jobs.type,"hook_studio"),eq(jobs.status,"completed"),sql`${jobs.input}->>'userId' = ${user.id}`,sql`${jobs.input}->>'channelId' = ${channel.id}`)).orderBy(desc(jobs.createdAt)).limit(20);
  const saved:SavedHook[]=rows.flatMap(row=>{const input=hookInputSchema.safeParse(row.input.creative),bundle=hookBundleSchema.safeParse(row.output?.bundle);return input.success&&bundle.success?[{id:row.id,input:input.data,bundle:bundle.data,selected:typeof row.output?.selected==="number"?row.output.selected:0,savedAt:row.createdAt.toISOString(),dnaChanged:!matchesDNARevision({dnaUpdatedAt:String(row.input.dnaUpdatedAt),generatedAt:row.createdAt.toISOString()},channel.updatedAt)}]:[];});
  return {hasChannel:true as const,name:channel.name,dna:channel.dna,dnaUpdatedAt:channel.updatedAt.toISOString(),nativeMode:await subscriptionMode(user.id),saved,initial:draft?saved.find(item=>item.id===draft)??null:null,missingDraft:Boolean(draft&&!saved.some(item=>item.id===draft))};
}
