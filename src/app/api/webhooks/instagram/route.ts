import {createHash,timingSafeEqual} from "node:crypto";
import {and,desc,eq} from "drizzle-orm";
import {NextResponse} from "next/server";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,jobs,platformConnections,projects,publications} from "@/db/schema";
import {validInstagramSignature,inboundInstagramMessages} from "@/integrations/instagram-webhook";
import {exactLinkRequest,releaseApprovalSchema} from "@/domain/release";

export async function GET(request:Request){
  const url=new URL(request.url),expected=process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN,supplied=url.searchParams.get("hub.verify_token");
  if(!expected||!supplied||url.searchParams.get("hub.mode")!=="subscribe")return new Response("Forbidden",{status:403});
  const a=Buffer.from(expected),b=Buffer.from(supplied);
  return a.length===b.length&&timingSafeEqual(a,b)?new Response(url.searchParams.get("hub.challenge")??""):new Response("Forbidden",{status:403});
}
export async function POST(request:Request){
  if(!databaseConfigured||process.env.CREATOR_ENABLE_REQUESTED_DMS!=="true")return NextResponse.json({error:"Messaging unavailable"},{status:503});
  if(Number(request.headers.get("content-length")??0)>256*1024)return new Response(null,{status:413});
  const raw=await request.text();if(Buffer.byteLength(raw)>256*1024)return new Response(null,{status:413});
  if(!validInstagramSignature(raw,request.headers.get("x-hub-signature-256"),process.env.INSTAGRAM_APP_SECRET))return new Response(null,{status:401});
  let data:unknown;try{data=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  for(const event of inboundInstagramMessages(data)){
    if(!event.message.text||!exactLinkRequest(event.message.text)||event.sender.id===event.recipient.id)continue;
    if(event.timestamp>Date.now()+60_000||Date.now()-event.timestamp>=24*60*60*1000)continue;
    // An account connected in multiple workspaces is ambiguous: never pick one.
    const accounts=await db.select().from(platformConnections).where(and(eq(platformConnections.platform,"instagram"),eq(platformConnections.externalAccountId,event.recipient.id),eq(platformConnections.status,"connected"))).limit(2);
    if(accounts.length!==1)continue;
    const account=accounts[0];
    const posts=await db.select({post:publications}).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).where(and(eq(projects.channelId,account.channelId),eq(publications.platform,"instagram"),eq(publications.status,"published"))).orderBy(desc(publications.publishedAt)).limit(1);
    const post=posts[0]?.post;if(!post?.publishedAt||post.publishedAt.getTime()>event.timestamp)continue;
    const [release]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,post.projectId),eq(artifacts.kind,"release_approval"),eq(artifacts.approved,true))).orderBy(desc(artifacts.revision)).limit(1);
    const config=releaseApprovalSchema.shape.destinations.safeParse(release?.payload&&"destinations" in release.payload?release.payload.destinations:null);
    if(!release||!config.success||!config.data.some(item=>item.platform==="instagram"&&item.requestedLinks))continue;
    const approvedAt=release.payload&&"approvedAt" in release.payload?Date.parse(String(release.payload.approvedAt)):NaN;
    if(!Number.isFinite(approvedAt)||approvedAt>event.timestamp)continue;
    // Bind a bare LINK request explicitly to the latest live episode. One reply
    // per follower/episode, even if Meta redelivers or the follower repeats LINK.
    const fingerprint=createHash("sha256").update(`${event.recipient.id}:${event.sender.id}:${post.id}`).digest("hex");
    await db.insert(jobs).values({projectId:post.projectId,type:"requested_link_dm",status:"queued",idempotencyKey:`requested-link:${fingerprint}`,input:{releaseId:release.id,platform:"instagram",accountId:event.recipient.id,senderId:event.sender.id,receivedAt:event.timestamp,text:event.message.text,messageId:event.message.mid},output:{phase:"eligibility_pending"}}).onConflictDoNothing();
  }
  return NextResponse.json({received:true});
}
export const runtime="nodejs";
