import {timingSafeEqual} from "node:crypto";
import {and,count,eq,gte,inArray} from "drizzle-orm";
import {NextResponse} from "next/server";
import {db,databaseConfigured} from "@/db/client";
import {jobs,publications} from "@/db/schema";
import {automationHealth,DELIVERY_JOB_TYPES} from "@/domain/automation-health";
import {unresolvedDeliveryJobs,unresolvedMainPosts} from "@/data/delivery-health";
import {loadOperatorWorkerHealth} from "@/data/worker-readiness";
import {SCHEDULE_JOB} from "@/domain/scheduled-release";

/** Read-only operator probe. Returns counts, never recipient data or credentials. */
export async function GET(request:Request){
  const expected=process.env.CREATOR_AUTOMATION_SECRET??"",a=Buffer.from(`Bearer ${expected}`),b=Buffer.from(request.headers.get("authorization")??"");
  const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
  if(expected.length<32||a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Unauthorized"},{status:401,headers});
  if(!databaseConfigured)return NextResponse.json({error:"Database unavailable"},{status:503,headers});
  try{
    const [beat]=await db.select({updatedAt:jobs.updatedAt,status:jobs.status,output:jobs.output}).from(jobs).where(eq(jobs.idempotencyKey,"creator-automation-heartbeat"));
    const recent=await db.select({type:jobs.type,status:jobs.status,count:count()}).from(jobs).where(and(inArray(jobs.type,[...DELIVERY_JOB_TYPES,SCHEDULE_JOB]),gte(jobs.updatedAt,new Date(Date.now()-24*60*60*1000)))).groupBy(jobs.type,jobs.status);
    // An unresolved delivery does not become healthy just because it is a day old.
    const unresolved=await db.select({type:jobs.type,status:jobs.status,count:count()}).from(jobs).where(unresolvedDeliveryJobs()).groupBy(jobs.type,jobs.status);
    const unresolvedPublications=await db.select({status:publications.status,count:count()}).from(publications).where(unresolvedMainPosts()).groupBy(publications.status);
    const report=automationHealth({beat,recent,unresolved,unresolvedPublications,paused:process.env.CREATOR_AUTOMATION_PAUSED==="true"});
    if(process.env.CREATOR_AUTOMATION_MODE==="comments_only"){
      const workers=await loadOperatorWorkerHealth(),alerts=report.alerts.filter(alert=>alert!=="WORKER_COMPLETION_STALE");
      if(!workers.comments.configured&&!workers.posting.configured)alerts.push("NO_BACKGROUND_CONNECTIONS");
      if(workers.comments.ready<workers.comments.configured)alerts.push("COMMENT_WORKER_UNAVAILABLE");
      if(workers.posting.ready<workers.posting.configured)alerts.push("POSTING_WORKER_UNAVAILABLE");
      const lastHeartbeatAt=[workers.comments.lastCompletedAt,workers.posting.lastCompletedAt].filter((at):at is string=>Boolean(at)).sort()[0]??null;
      const heartbeatFresh=!report.paused&&workers.comments.configured+workers.posting.configured>0&&workers.comments.ready===workers.comments.configured&&workers.posting.ready===workers.posting.configured;
      return NextResponse.json({...report,workers,lastHeartbeatAt,heartbeatFresh,alerts,needsAttention:alerts.length>0},{status:alerts.length?503:200,headers});
    }
    return NextResponse.json(report,{status:report.needsAttention?503:200,headers});
  }catch{return NextResponse.json({error:"Operational check unavailable",needsAttention:true,alerts:["DATABASE_CHECK_FAILED"]},{status:503,headers});}
}
export const runtime="nodejs";
