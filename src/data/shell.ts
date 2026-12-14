import "server-only";
import { desc,eq,sql } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { artifacts,channels,projects } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
export async function loadShellWorkspace(){if(!databaseConfigured)return{user:null,projects:[]};const user=await currentUser();if(!user)return{user:null,projects:[]};const rows=await db.select({id:projects.id,title:projects.title,stage:projects.stage,nextAction:projects.nextAction,updatedAt:projects.updatedAt,direct:sql<boolean>`exists(select 1 from ${artifacts} where ${artifacts.projectId}=${projects.id} and ${artifacts.kind}='direct_upload_brief')`}).from(projects).innerJoin(channels,eq(projects.channelId,channels.id)).where(eq(channels.userId,user.id)).orderBy(desc(projects.updatedAt)).limit(100);return{user:{name:user.name,email:user.email,image:user.image},projects:rows.map(row=>({...row,updatedAt:row.updatedAt.toISOString()}))}}
