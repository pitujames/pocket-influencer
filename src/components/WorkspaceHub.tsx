import Link from "next/link";
import {ArrowRight,ArrowUpRight,CalendarDays,Check,ChevronRight,Link2,ShieldCheck,Sparkles} from "lucide-react";
import {WORKSPACE_SECTIONS,WORKSPACE_TOOLS,workspaceToolHref,workspaceProjectDestination,type WorkspaceSection} from "@/domain/workspace-sections";
import {PLATFORMS,PLATFORM_LABEL,type Platform} from "@/domain/platforms";
import {displaySchedule} from "@/domain/display-time";
import {ReleaseCalendar} from "./ReleaseCalendar";
import {ChannelHealthDashboard} from "./ChannelHealthDashboard";
import {WorkspaceScopePicker} from "./WorkspaceScopePicker";
import type {WorkspaceHubData} from "@/data/workspace-hub";

const formatTime=(value:string|null)=>value?displaySchedule(value,"Asia/Kolkata"):"Not checked yet";
const metric=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)?new Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(value):"Unavailable";
const scheduleState:Record<string,string>={scheduled:"Provider schedule confirmed",scheduled_pending:"Saved · awaiting preparation",scheduled_processing:"Preparing",scheduled_ready:"Ready · waiting for release",scheduled_native_pending:"Provider confirmation pending"};
function Status({value,tone="neutral"}:{value:string;tone?:"good"|"attention"|"neutral"}){return <span className={`hub-status hub-status-${tone}`}><i/>{value}</span>;}

function Connections({data}:{data:WorkspaceHubData}){
 const drive=data.connections.find(row=>row.platform==="google_drive");
 return <>
  <section className="hub-block" aria-labelledby="social-connections"><div className="hub-block-heading"><div><span className="hub-kicker">YOUR SOCIAL ACCOUNTS</span><h2 id="social-connections">Every channel, one place.</h2></div><Link href="/accounts">Manage accounts <ArrowRight size={14}/></Link></div>
   <div className="hub-accounts">{PLATFORMS.map(platform=>{const saved=data.connections.find(row=>row.platform===platform),connected=platform==="youtube"?data.google.connected:saved?.status==="connected",attention=platform==="youtube"?!connected:saved?.status==="needs_attention",analytics=data.analytics?.platforms.find(row=>row.platform===platform);return <article key={platform} className="hub-account"><header><span className={`hub-platform-mark hub-platform-${platform}`}>{PLATFORM_LABEL[platform].slice(0,2)}</span><h3>{PLATFORM_LABEL[platform]}</h3><Status value={connected?"Permission saved":attention?"Needs review":"Not connected"} tone={connected?"good":attention?"attention":"neutral"}/></header>
    <p>{connected?"Connection saved. Fresh actions still need provider confirmation.":"Connect this account to use its supported publishing and insights tools."}</p>
    {analytics&&<><p className="hub-video-scope"><strong>Latest imported public video</strong><br/>{analytics.selectedVideo?<Link href={`/learn?project=${analytics.selectedVideo.id}`}>{analytics.selectedVideo.title}</Link>:"No public video imported yet"}</p><div className="hub-account-metrics"><span><small>This video’s saved views</small><strong>{metric(analytics.latestMetrics.views)}</strong></span><span><small>Imported videos · app inventory</small><strong>{analytics.importedVideos??analytics.publishedPosts}</strong></span></div><p className="hub-caption">Account-wide totals: not imported. Open the native dashboard to choose its reporting period.</p></>}
    <small className="hub-evidence">{analytics?.lastCapturedAt?`Metrics captured ${formatTime(analytics.lastCapturedAt)}`:`Connection check: ${formatTime(platform==="youtube"?data.google.checkedAt:saved?.verifiedAt??null)}`}</small>
    <footer><Link href="/accounts">{connected?"Review access":"Connect / reconnect"}<ChevronRight size={13}/></Link>{analytics&&<a href={analytics.nativeUrl} target="_blank" rel="noopener noreferrer">Open dashboard <ArrowUpRight size={13}/></a>}</footer>
   </article>;})}</div>
   <p className="hub-caption">Each number belongs to the named video and capture time, not lifetime account totals. Imported videos are deduplicated saved provider IDs, not a complete native channel inventory. Missing data stays unavailable.</p>
  </section>
  <section className="hub-block" aria-labelledby="ai-storage"><div className="hub-block-heading"><div><span className="hub-kicker">THE REST OF YOUR WORKSPACE</span><h2 id="ai-storage">Your AI, files & background work.</h2></div></div>
   <div className="hub-service-grid">
    {([['Gemini','gemini'],['Meta AI','meta_ai']] as const).map(([name,assistant])=><article className="hub-service" key={assistant}><Sparkles size={19}/><h3>{name}</h3><Status value="Work in progress"/><p>Connection and Companion launching are paused while the integration is improved. Saved answers remain available.</p></article>)}
    <article className="hub-service"><Sparkles size={19}/><h3>My API</h3><Status value={data.api?"Active API saved":"No active API"} tone={data.api?"good":"neutral"}/><p>{data.api?`${data.api.provider} · ${data.api.model}. A saved connection does not verify usage allowance.`:"Optional API setup stays separate from your Pro subscription."} Opening this dashboard starts no model request.</p><Link href="/settings/brain">API settings <ArrowRight size={14}/></Link></article>
    <article className="hub-service"><Link2 size={19}/><h3>Google Drive</h3><Status value={drive?.status==="connected"?"Connection saved":drive?.status==="needs_attention"?"Needs review":"Not connected"} tone={drive?.status==="connected"?"good":drive?.status==="needs_attention"?"attention":"neutral"}/><p>Private video masters, space and archive status. A saved grant alone does not prove a video uploaded successfully.</p><Link href={`/settings/storage?channel=${data.channel.id}`}>Open video storage <ArrowRight size={14}/></Link></article>
   </div>
  </section>
 </>;
}

function Workers({data}:{data:WorkspaceHubData}){
 return <section className="hub-worker-strip" aria-label="Background health">{([['comments','Comment checks','/settings/automation'],['posting','Scheduled posting','/settings/scheduler']] as const).map(([key,title,href])=>{const worker=data.workers[key];return <Link key={key} href={href}><ShieldCheck size={19}/><span><strong>{title}</strong><small>{worker?.ready?`Last completion ${formatTime(worker.lastCompletedAt)}`:worker?.message??"Status unavailable"}</small></span><Status value={worker?.ready?"Check completed":"Needs review"} tone={worker?.ready?"good":"attention"}/></Link>;})}</section>;
}

function Calendar({data}:{data:WorkspaceHubData}){return <ReleaseCalendar rows={data.calendar}/>;}

export function WorkspaceHub({section,data,preview=false}:{section:WorkspaceSection;data:WorkspaceHubData;preview?:boolean}){
 const info=WORKSPACE_SECTIONS.find(row=>row.id===section)!,project=data.projects.find(row=>row.id===data.projectId);
 const context={channelId:data.channel.id,projectId:data.projectId};
 const toolList=(<section className="hub-block" aria-labelledby="hub-tools"><div className="hub-block-heading"><div><span className="hub-kicker">{section==="ideas"?"PICK YOUR STARTING POINT":"YOUR TOOLS"}</span><h2 id="hub-tools">{section==="ideas"?"What are we making next?":section==="connections"?"Manage your workspace":"Everything for this step."}</h2></div></div>
   <nav className={`hub-tools ${section==="ideas"?"hub-idea-tools":""}`} aria-label={`${info.title} tools`}>{WORKSPACE_TOOLS[section].map((tool,index)=>{const blocked=tool.project&&!project;return blocked?<div className="hub-tool hub-tool-locked" key={tool.title}><span className="hub-tool-index">{String(index+1).padStart(2,"0")}</span><h3>{tool.title}</h3><p>{tool.description}</p><small>Select a video above</small></div>:<Link className="hub-tool" key={tool.title} href={workspaceToolHref(tool,context)}><span className="hub-tool-index">{String(index+1).padStart(2,"0")}</span><h3>{tool.title}</h3><p>{tool.description}</p><ArrowUpRight size={17} className="hub-tool-arrow" aria-hidden="true"/></Link>;})}</nav>
  </section>);
 return <main className={`content workspace-hub hub-${info.tone}`}>
  <nav className="hub-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={12}/><span>{info.title}</span></nav>
  <header className="hub-heading"><div><span className="hub-kicker">{info.number} / YOUR CREATOR TEAM</span><h1>{info.title}</h1><p>{info.description}</p></div><Link className="hub-projects" href="/projects">My projects <ArrowRight size={14}/></Link></header>
  {preview&&<p className="hub-caption">LOCAL PREVIEW · fictional data · no account requests or changes</p>}
  <WorkspaceScopePicker section={section} channels={data.channels} channelId={data.channel.id} projects={data.projects} projectId={data.projectId} showProjects={["planning","publishing","growth"].includes(section)}/>
  {section==="ideas"&&<p className="hub-context"><Check size={14}/><span>Guided by <strong>{data.channel.name}</strong> · {data.channel.niche}. Location, format and assistant choices are inside each brief.</span></p>}
  {["planning","publishing","growth"].includes(section)&&!project&&<p className="hub-context">Choose a video above to open its plan, release or results. You can also start a new video below.</p>}
  {project&&["planning","publishing","growth"].includes(section)&&<div className="hub-selected"><span>WORKING ON</span><strong>{project.title}</strong><Link href={`${workspaceProjectDestination(section,project.stage)}?project=${project.id}`}>Open video <ArrowUpRight size={15}/></Link></div>}
  {section==="connections"&&<ChannelHealthDashboard data={data} preview={preview}/>}
  {section==="connections"?<details className="health-settings"><summary>Connection & workspace settings</summary><Connections data={data}/>{toolList}<details><summary>Setup support · advanced</summary><p><Link href="/settings/operations">Open setup diagnostics →</Link></p></details></details>:toolList}
  {section==="publishing"&&<Workers data={data}/>}
  {section==="planning"&&!project&&<Link className="hub-next" href={`/settings/assistant?task=hooks&channel=${data.channel.id}`}>Have a new idea? Start its brief <ArrowRight size={16}/></Link>}
  {section==="growth"&&<section className="hub-learning"><Sparkles size={20}/><div><h2>One useful lesson. A better next video.</h2><p>Review watch time, saves, shares and audience fit in platform results. Save the supported observation in Learn, then take it into your next idea and team plan. Your DNA changes only with your approval.</p><Link href={`/analytics?channel=${data.channel.id}`}>Review platform results <ArrowRight size={14}/></Link></div></section>}
  {["publishing","growth"].includes(section)&&<Calendar data={data}/>}
  <footer className="hub-footer"><span>One channel brief. Every step connected.</span><Link href={`/workspace/${WORKSPACE_SECTIONS[(WORKSPACE_SECTIONS.findIndex(row=>row.id===section)+1)%5].id}${data.projectId?`?project=${data.projectId}`:`?channel=${data.channel.id}`}`}>Next: {WORKSPACE_SECTIONS[(WORKSPACE_SECTIONS.findIndex(row=>row.id===section)+1)%5].title} <ArrowRight size={14}/></Link></footer>
 </main>;
}
