import{after,NextResponse}from"next/server";
import{db,databaseConfigured}from"@/db/client";
import{jobs}from"@/db/schema";
import{authenticateCommentScheduler}from"@/automation/comment-scheduler";
import{parseCommentSchedulerKey,commentHeartbeatKey}from"@/domain/comment-scheduler";
import{runChannelComments}from"@/automation/runner";
export const runtime="nodejs";export const maxDuration=300;
export async function GET(request:Request){
 const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
 if(!parseCommentSchedulerKey(request.headers.get("authorization"),process.env.CREATOR_AUTOMATION_SECRET))return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 if(!databaseConfigured)return NextResponse.json({error:"Database unavailable"},{status:503,headers});
 const grant=await authenticateCommentScheduler(request.headers.get("authorization"));if(!grant)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 if(process.env.CREATOR_AUTOMATION_PAUSED==="true"||process.env.CREATOR_AUTOMATION_MODE!=="comments_only")return NextResponse.json({accepted:false,error:"Comments-only worker is paused or unavailable"},{status:503,headers});
 await db.insert(jobs).values({type:"comment_heartbeat",status:"starting",idempotencyKey:commentHeartbeatKey(grant.channelId),input:{channelId:grant.channelId,acceptedAt:new Date().toISOString()}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{input:{channelId:grant.channelId,acceptedAt:new Date().toISOString()}}});
 after(async()=>{try{await runChannelComments(grant.channelId);}catch{console.error("Comment worker completion unavailable.");}});
 return NextResponse.json({accepted:true,scope:"comments_only"},{headers});
}
