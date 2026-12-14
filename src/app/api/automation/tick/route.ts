import { timingSafeEqual } from "node:crypto";
import { after,NextResponse } from "next/server";
import { db,databaseConfigured } from "@/db/client";
import { jobs } from "@/db/schema";
import { runCreatorAutomation } from "@/automation/runner";
export const runtime="nodejs";
export const maxDuration=300;
export async function GET(request:Request){
 const expected=process.env.CREATOR_AUTOMATION_SECRET??"";const supplied=request.headers.get("authorization")??"";
 const a=Buffer.from(`Bearer ${expected}`);const b=Buffer.from(supplied);
 if(expected.length<32||a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Unauthorized"},{status:401});
 if(!databaseConfigured)return NextResponse.json({error:"Database unavailable"},{status:503});
 if(process.env.CREATOR_AUTOMATION_PAUSED==="true")return NextResponse.json({accepted:false,error:"Automation is paused"},{status:503,headers:{"Cache-Control":"no-store"}});
 // A tick receipt must not refresh the last successful completion timestamp.
 await db.insert(jobs).values({type:"automation_heartbeat",status:"starting",idempotencyKey:"creator-automation-heartbeat",input:{acceptedAt:new Date().toISOString()}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{input:{acceptedAt:new Date().toISOString()}}});
 after(async()=>{try{await runCreatorAutomation();}catch{console.error("CreatorCrew background run could not record its completion.");}});
 return NextResponse.json({accepted:true},{headers:{"Cache-Control":"no-store"}});
}
