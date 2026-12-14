import "server-only";
import {createHash} from "node:crypto";
import {and,desc,eq,inArray,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {aiConnections,artifacts,channels,comments,jobs,performanceSnapshots,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {subscriptionMode} from "@/assistant/state";
import {workbenchInputSchema,workbenchResultsSchema,workbenchPrompt,teamBriefText,type WorkbenchContext,type WorkbenchDraft,type WorkbenchInput} from "@/domain/ai-workbench";
import {dnaResearchSchema} from "@/domain/channel-intelligence";
import {creativeDirections,originalPostLinks,type PreviousDirections} from "@/domain/creative-directions";

function canonical(value:unknown):unknown{return Array.isArray(value)?value.map(canonical):value!==null&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,canonical(item)])):value;}
export const workbenchHash=(value:unknown)=>createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");

export async function loadWorkbenchContext(userId:string,input:WorkbenchInput):Promise<WorkbenchContext|null>{
  const[channel]=await db.select().from(channels).where(and(eq(channels.id,input.channelId),eq(channels.userId,userId))).limit(1);if(!channel)return null;
  const[project]=input.projectId?await db.select().from(projects).where(and(eq(projects.id,input.projectId),eq(projects.channelId,channel.id))).limit(1):[];
  if(input.projectId&&!project)return null;
  const previousDirections:PreviousDirections[]=[];let parentId=input.continuationOf;
  for(let depth=0;parentId&&depth<10;depth++){
    const [row]=await db.select().from(jobs).where(and(eq(jobs.id,parentId),eq(jobs.type,"ai_workbench"),sql`${jobs.input}->>'userId'=${userId}`)).limit(1);
    const parent=row?readWorkbenchDraft(row):null;
    if(!parent||parent.input.channelId!==input.channelId||parent.input.task!==input.task||parent.input.projectId!==input.projectId||!["ideas","research"].includes(input.task))return null;
    const a={...input,continuationOf:undefined},b={...parent.input,continuationOf:undefined};if(workbenchHash(a)!==workbenchHash(b))return null;
    const texts=[parent.results.pro,parent.results.api].filter(Boolean);if(!texts.length)return null;
    previousDirections.push({draftId:parent.id,titles:[...new Set(texts.flatMap(text=>creativeDirections(text).map(row=>row.title)))].slice(0,24),links:[...new Set(texts.flatMap(text=>originalPostLinks(text).map(row=>row.url)))].slice(0,24)});
    parentId=parent.input.continuationOf;
  }
  if(parentId)return null;
  const planRows=project?await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,project.id),inArray(artifacts.kind,["master_plan","creator_plan"]))).orderBy(desc(artifacts.revision)).limit(1):[];
  const postRows=project?await db.select({id:publications.id,platform:publications.platform,url:publications.externalUrl,publishedAt:publications.publishedAt}).from(publications).where(eq(publications.projectId,project.id)):[];
  const postIds=postRows.map(row=>row.id),platforms=new Map(postRows.map(row=>[row.id,row.platform]));
  const commentRows=input.task==="engage"&&postIds.length?await db.select({id:comments.id,body:comments.body,publicationId:comments.publicationId,replied:comments.replied}).from(comments).where(inArray(comments.publicationId,postIds)).orderBy(desc(comments.postedAt)).limit(20):[];
  const metricRows=input.task==="learn"&&postIds.length?await db.select().from(performanceSnapshots).where(inArray(performanceSnapshots.publicationId,postIds)).orderBy(desc(performanceSnapshots.capturedAt)).limit(20):[];
  const useHistory=["ideas","hooks","plan","publish","learn"].includes(input.task);
  const history=useHistory?await db.select({publicationId:publications.id,projectTitle:projects.title,url:publications.externalUrl,publishedAt:publications.publishedAt,platform:publications.platform,capturedAt:performanceSnapshots.capturedAt,sourceStatus:performanceSnapshots.sourceStatus,metrics:performanceSnapshots.metrics}).from(performanceSnapshots)
    .innerJoin(publications,eq(performanceSnapshots.publicationId,publications.id)).innerJoin(projects,and(eq(publications.projectId,projects.id),eq(projects.channelId,channel.id)))
    .orderBy(desc(performanceSnapshots.capturedAt)).limit(60):[];
  const seenPosts=new Set(postIds);const channelHistory=history.filter(row=>{if(seenPosts.has(row.publicationId))return false;seenPosts.add(row.publicationId);return true;}).slice(0,12);
  const lessons=useHistory?await loadChosenAILessons(userId,channel.id):"";
  const references=await db.select({output:jobs.output}).from(jobs).where(and(eq(jobs.type,"niche_finding"),eq(jobs.status,"completed"),sql`${jobs.input}->>'userId'=${userId}`,sql`${jobs.input}->>'channelId'=${channel.id}`)).orderBy(desc(jobs.createdAt)).limit(4);
  const publicRows=await db.select({output:jobs.output}).from(jobs).where(and(eq(jobs.type,"dna_research"),eq(jobs.status,"completed"),sql`${jobs.input}->>'userId'=${userId}`,sql`${jobs.input}->>'channelId'=${channel.id}`)).orderBy(desc(jobs.createdAt)).limit(1);
  const research=dnaResearchSchema.safeParse(publicRows[0]?.output?.research);
  const publicEvidence=research.success&&research.data.channelId===channel.id&&research.data.dnaUpdatedAt===channel.updatedAt.toISOString()&&research.data.videos.length?[{source:"saved_public_metadata",footageInspected:false,liveTrendVerified:false,...research.data,
    videos:research.data.videos.map(video=>({...video,url:`https://www.youtube.com/watch?v=${video.id}`})),comparisons:research.data.comparisons.map(video=>({...video,url:`https://www.youtube.com/watch?v=${video.id}`}))}]:[];
  const briefs=project?await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,project.id),eq(artifacts.kind,"ai_team_brief"))).orderBy(desc(artifacts.revision)).limit(4):[];
  return{channel:{id:channel.id,name:channel.name,dna:channel.dna,dnaUpdatedAt:channel.updatedAt.toISOString()},project:project?{id:project.id,title:project.title,originalIdea:project.originalIdea.slice(0,10000),revision:project.revision,stage:project.stage}:null,
    plan:planRows[0]?.payload??null,savedComments:commentRows.map(row=>({id:row.id,body:row.body.slice(0,1000),platform:platforms.get(row.publicationId)??"unknown",replied:row.replied})),
    savedMetrics:[...metricRows.map(row=>({scope:"video_snapshot",publicationId:row.publicationId,url:postRows.find(post=>post.id===row.publicationId)?.url??null,publishedAt:postRows.find(post=>post.id===row.publicationId)?.publishedAt?.toISOString()??null,platform:platforms.get(row.publicationId)??"unknown",capturedAt:row.capturedAt.toISOString(),sourceStatus:row.sourceStatus,metrics:row.metrics})),...channelHistory.map(row=>({...row,scope:"video_snapshot",publishedAt:row.publishedAt?.toISOString()??null,capturedAt:row.capturedAt.toISOString()}))],
    references:[...references.map(row=>row.output?.finding).filter(Boolean),...publicEvidence],teamBriefs:[...briefs.map(row=>row.payload),...(lessons?[{source:"creator_selected_learning",text:lessons,measuredEvidence:false}]:[])],...(previousDirections.length?{previousDirections}:{})};
}
export function readWorkbenchDraft(row:typeof jobs.$inferSelect):WorkbenchDraft|null{
  const input=workbenchInputSchema.safeParse(row.input.creative),results=workbenchResultsSchema.safeParse(row.output?.results??{pro:"",api:""});
  if(!input.success||!results.success||!row.input.context||typeof row.input.context!=="object"||typeof row.output?.version!=="number")return null;
  const context=row.input.context as unknown as WorkbenchContext;
  if(!context.channel||context.channel.id!==input.data.channelId||typeof context.channel.dnaUpdatedAt!=="string"||!Array.isArray(context.savedComments)||!Array.isArray(context.savedMetrics)||!Array.isArray(context.references)||!Array.isArray(context.teamBriefs))return null;
  return{id:row.id,input:input.data,context,prompt:workbenchPrompt(input.data,context),version:row.output.version,results:results.data,
    ...(row.output.handoff?{handoff:row.output.handoff as WorkbenchDraft["handoff"]}:{}),savedAt:row.updatedAt.toISOString()};
}
export async function loadAIWorkbench(options:{channelId?:string;projectId?:string;draftId?:string}={}){
  if(!databaseConfigured)return null;const user=await currentUser();if(!user)return null;
  const[channelRows,projectRows]=await Promise.all([db.select().from(channels).where(eq(channels.userId,user.id)).orderBy(desc(channels.createdAt)),db.select({id:projects.id,title:projects.title,channelId:projects.channelId,originalIdea:projects.originalIdea}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).orderBy(desc(projects.updatedAt)).limit(100)]);
  let selected=options.channelId?channelRows.find(row=>row.id===options.channelId):options.projectId?channelRows.find(row=>row.id===projectRows.find(project=>project.id===options.projectId)?.channelId):channelRows[0];
  let initial:WorkbenchDraft|null=null;
  if(options.draftId){const[row]=await db.select().from(jobs).where(and(eq(jobs.id,options.draftId),eq(jobs.type,"ai_workbench"),sql`${jobs.input}->>'userId'=${user.id}`)).limit(1);initial=row?readWorkbenchDraft(row):null;if(initial)selected=channelRows.find(row=>row.id===initial!.input.channelId);}
  if(!selected)return{hasChannel:false as const,missing:Boolean(options.channelId||options.projectId||options.draftId)};
  const rows=await db.select().from(jobs).where(and(eq(jobs.type,"ai_workbench"),sql`${jobs.input}->>'userId'=${user.id}`,sql`${jobs.input}->>'channelId'=${selected.id}`)).orderBy(desc(jobs.updatedAt)).limit(20);
  const[brain]=await db.select({provider:aiConnections.provider,model:aiConnections.model}).from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  const nativeMode=await subscriptionMode(user.id);
  // Preview only the same existing public/supplied evidence used by this brief.
  // Connected-account history jobs are deliberately NOT included or exported.
  const referencePreview=initial?.context.references??(await loadWorkbenchContext(user.id,{channelId:selected.id,task:"research",idea:"Review available saved public references for this channel.",facts:"",duration:30,filming:"solo_phone"}))?.references??[];
  return{hasChannel:true as const,channels:channelRows.map(row=>({id:row.id,name:row.name})),channel:{id:selected.id,name:selected.name,dna:selected.dna},projects:projectRows.filter(row=>row.channelId===selected.id).map(row=>({...row,originalIdea:row.originalIdea.slice(0,3000)})),
    preferences:options.projectId&&rows.some(row=>row.projectId===options.projectId)?readWorkbenchDraft(rows.find(row=>row.projectId===options.projectId)!)?.input:rows[0]?readWorkbenchDraft(rows[0])?.input:undefined,initial,saved:rows.flatMap(row=>{const draft=readWorkbenchDraft(row);return draft?[{id:draft.id,title:draft.input.idea.slice(0,85),task:draft.input.task,handedOff:Boolean(draft.handoff),savedAt:draft.savedAt}]:[]}),
    api:!nativeMode&&brain?brain:null,nativeMode,referencePreview,missingDraft:Boolean(options.draftId&&!initial)};
}

/** Private, creator-selected input. It never becomes measured evidence or approved publishing copy. */
export async function loadProjectTeamBrief(userId:string,projectId:string){
  const rows=await db.select({payload:artifacts.payload,dnaUpdatedAt:channels.updatedAt}).from(artifacts).innerJoin(projects,eq(artifacts.projectId,projects.id)).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId)))
    .where(and(eq(projects.id,projectId),eq(artifacts.kind,"ai_team_brief"))).orderBy(desc(artifacts.revision)).limit(7);
  const seen=new Set<string>();return rows.flatMap(row=>{const payload=row.payload as Record<string,unknown>|null;if(!payload||typeof payload.task!=="string"||seen.has(payload.task)||typeof payload.text!=="string"||!row.dnaUpdatedAt||payload.dnaUpdatedAt!==row.dnaUpdatedAt.toISOString())return[];seen.add(payload.task);return[teamBriefText(payload.task as WorkbenchInput["task"],`Creator's original request: ${String(payload.originalIdea??"")}\nCreator-supplied facts: ${String(payload.facts??"")}\nLength: ${String(payload.duration??"unspecified")}s. Filming: ${String(payload.filming??"unspecified")}\n\n${payload.text}`)];}).join("\n\n");
}

export async function loadChosenAILessons(userId:string,channelId:string){
 const rows=await db.select({payload:artifacts.payload,dnaUpdatedAt:channels.updatedAt}).from(artifacts).innerJoin(projects,eq(artifacts.projectId,projects.id)).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId)))
  .where(and(eq(channels.id,channelId),eq(artifacts.kind,"ai_team_brief"),sql`${artifacts.payload}->>'task'='learn'`)).orderBy(desc(artifacts.createdAt)).limit(3);
 return rows.flatMap(row=>{const payload=row.payload as Record<string,unknown>|null;return payload&&row.dnaUpdatedAt&&payload.dnaUpdatedAt===row.dnaUpdatedAt.toISOString()&&typeof payload.text==="string"?[teamBriefText("learn",`Assistant-reported analysis, not a verified metric snapshot. Source declaration: ${JSON.stringify(payload.analysisOrigin??{assistant:"unspecified",accessVerifiedByCreatorCrew:false,providerMetricSnapshot:false})}\n${payload.text}`)]:[];}).join("\n\n");
}

/** Rendering only: an owned, creator-selected answer, never a verified metric snapshot. */
export async function loadSelectedAnswerForView(userId:string,projectId:string,task:WorkbenchInput["task"]){
 const[row]=await db.select({payload:artifacts.payload,dnaUpdatedAt:channels.updatedAt}).from(artifacts).innerJoin(projects,eq(artifacts.projectId,projects.id)).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(and(eq(projects.id,projectId),eq(artifacts.kind,"ai_team_brief"),sql`${artifacts.payload}->>'task'=${task}`)).orderBy(desc(artifacts.revision)).limit(1);
 const value=row?.payload as Record<string,unknown>|undefined;
 if(!value||value.dnaUpdatedAt!==row.dnaUpdatedAt.toISOString()||typeof value.text!=="string")return null;
 const origin=value.analysisOrigin as Record<string,unknown>|undefined;
 return{text:value.text,assistant:origin?.assistant==="meta_ai"?"Meta AI":origin?.assistant==="gemini"?"Gemini":origin?.assistant==="api"?"API":"Your assistant",reportedAccount:typeof origin?.reportedAccount==="string"?origin.reportedAccount:null,requestedWindow:typeof origin?.requestedWindow==="string"?origin.requestedWindow:null};
}
