import "server-only";import {isProjectId} from "@/domain/project-id";
import { and,desc,eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { artifacts,channels,projects } from "@/db/schema";
import {creatorPlanSchema} from "@/domain/creator-plan";
import { masterPlanSchema } from "@/domain/plan-schema";
import { currentUser } from "@/lib/current-user";
export async function loadPlanWorkspace(projectId?:string){if(!databaseConfigured||!isProjectId(projectId))return null;const user=await currentUser();if(!user)return null;const[row]=await db.select({project:projects}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,projectId)).limit(1);if(!row)return null;const[artifact]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,projectId),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);const parsed=artifact?masterPlanSchema.safeParse(artifact.payload):null;const[simple]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,projectId),eq(artifacts.kind,"creator_plan"))).orderBy(desc(artifacts.revision)).limit(1);const creator=simple?creatorPlanSchema.safeParse(simple.payload):null;return{creator:creator?.success?{id:simple.id,revision:simple.revision,approved:simple.approved,payload:creator.data}:null,project:row.project,plan:parsed?.success?parsed.data:null,artifactId:artifact?.id??null,approved:Boolean(artifact?.approved)}}
