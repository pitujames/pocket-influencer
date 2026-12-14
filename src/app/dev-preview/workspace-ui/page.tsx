import CommentsPreview from "./comments-fixture";
import UploadPreview from "./upload-fixture";
import WorkersPreview from "./workers-fixture";
import {creatorPlanFromAnswer} from "@/domain/creator-plan";
import {CreatorPlanWorkspace} from "@/components/CreatorPlanWorkspace";
import {workbenchTaskSchema} from "@/domain/ai-workbench";
import {BatchPublishButton} from "@/components/BatchPublishButton";
import CompanionDemo from "./companion-demo";
import {COMPANION_PACKAGE_VERSION} from "@/companion/package";
import {CompanionSetup} from "@/components/CompanionSetup";
import {AIWorkbench} from "@/components/AIWorkbench";
import {workbenchFixture} from "./ai-workbench-fixture";
import {showdownFixture,fullPlanAnswer} from "./showdown-fixture";
import {ideaCardsFixture} from "./idea-cards-fixture";
import {ProviderSetupGuide} from "@/components/ProviderSetupGuide";
import {notFound} from "next/navigation";
import Link from "next/link";
import {AppShell,type ShellWorkspace} from "@/components/AppShell";
import {PageIntro} from "@/components/PageIntro";
import {HomeHub} from "@/components/HomeHub";
import {WorkspaceHub} from "@/components/WorkspaceHub";
import {workspaceSection} from "@/domain/workspace-sections";
import {channelHealthFixture} from "./channel-health-fixture";
import {hubFixture} from "./hub-fixture";
import "../../workspace/hub.css";
import {HookStudio} from "@/components/HookStudio";
import {hookFixtureSaved} from "./hook-fixture";
import {ProjectLibrary} from "@/components/ProjectLibrary";
import {PlatformConnections} from "@/components/PlatformConnections";
import type {PlatformConnectionView} from "@/data/platforms";
import {PLATFORM_LABEL,type Platform} from "@/domain/platforms";
import StoragePreview from "./storage-fixture";
import DiscoveryPreview from "../discover/page";
import AnalyticsPreview from "../analytics/page";
import AssistantPreview from "../assistant/page";
import "../../projects/projects.css";
import "../../settings/platforms/platforms.css";
import "../../accounts/accounts.css";
import "../../home.css";
import "../../hooks/hooks.css";

// Local UI fixtures only. No production access or real connection grants.
export default async function WorkspacePreview({searchParams}:{searchParams:Promise<{view?:string;empty?:string;task?:string}>}){
  if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)notFound();
  const {view="projects",empty,task}=await searchParams;const taskChoice=workbenchTaskSchema.safeParse(task);
  const workspace:ShellWorkspace={user:{name:"Demo Creator",email:"demo@example.test"},projects:[
    {id:"00000000-0000-4000-8000-000000000001",title:"Day 13: A subscriber’s favourite food spot",stage:"edit",nextAction:"Upload your finished video",updatedAt:"2026-10-28T10:00:00Z",direct:true},
    {id:"00000000-0000-4000-8000-000000000002",title:"Two friends. One bill. Who picks the better order?",stage:"plan",nextAction:"Review your story and shot list",updatedAt:"2026-10-27T10:00:00Z"},
    {id:"00000000-0000-4000-8000-000000000003",title:"The little stall we almost walked past",stage:"learn",nextAction:"Review saved performance",updatedAt:"2026-10-26T10:00:00Z",direct:true},
    {id:"00000000-0000-4000-8000-000000000004",title:"One dish, three honest reactions",stage:"engage",nextAction:"Review comment drafts",updatedAt:"2026-10-25T10:00:00Z"},
  ]};
  const hub=workspaceSection(view.replace(/^hub-/,""));
  if(view==="hook-showdown")return <AppShell workspace={workspace} previewPath="/hooks"><AIWorkbench {...showdownFixture}/></AppShell>;
  if(view==="full-creator-plan")return <AppShell workspace={workspace} previewPath="/plan"><main className="content"><CreatorPlanWorkspace projectId="00000000-0000-4000-8000-000000000001" plan={{id:"00000000-0000-4000-8000-000000000099",revision:1,approved:false,payload:creatorPlanFromAnswer({...showdownFixture.initial,input:{...showdownFixture.initial.input,task:"plan"}},fullPlanAnswer)}} preview/></main></AppShell>;
  if(view==="idea-scan")return <AppShell workspace={workspace} previewPath="/settings/assistant"><AIWorkbench {...ideaCardsFixture} initial={empty==="1"?null:ideaCardsFixture.initial} api={{provider:"google",model:"fictional-preview"}} nativeMode={false} task="ideas"/></AppShell>;
  if(view==="idea-cards")return <AppShell workspace={workspace} previewPath="/settings/assistant"><AIWorkbench {...ideaCardsFixture}/></AppShell>;
  if(view==="setup-guide")return <AppShell workspace={workspace} previewPath="/settings/assistant"><ProviderSetupGuide provider="meta_ai" returnTo="/dev-preview/workspace-ui?view=idea-cards" api={null} version={COMPANION_PACKAGE_VERSION}/></AppShell>;
  if(view.startsWith("hub-")&&hub)return <AppShell workspace={workspace} previewPath={`/workspace/${hub.id}`}><WorkspaceHub section={hub.id} data={{...(hub.id==="connections"?channelHealthFixture:hubFixture),projectId:empty==="1"?undefined:hubFixture.projects[0].id}} preview/></AppShell>;
  const connections:PlatformConnectionView[]=(['youtube','instagram','facebook','threads','pinterest','snapchat','x'] as Platform[]).map((platform,index)=>({platform,label:PLATFORM_LABEL[platform],status:index<4?"connected":"not_connected",configured:false,accountName:index<4?"Fictional Demo Channel":undefined,note:"Illustrative saved status only",scopes:[],capabilities:index<4?["Illustrative capability—not a verified permission"]:[],channelHealth:{status:"unavailable",label:"Fictional status",summary:"Visual example only. No real provider was contacted.",metrics:[]},env:[],callback:""}));
  const tabs=[['upload','Upload check'],['workers','Background status'],['home','Home'],['comments','Comments'],['hooks','Hook Builder'],['creator-plan','Shooting plan'],['batch','Combined post'],['projects','Projects'],['discover','Discover'],['analytics','Analytics'],['assistant','AI Companion'],['companion','Companion'],['companion-demo','Transfer QA'],['accounts','Accounts'],['storage','Video storage']];
  return <AppShell workspace={workspace} previewPath={view==="home"?"/":view==="assistant"?"/settings/assistant":view==="storage"?"/settings/storage":`/${view}`}><div className="workspace-preview-bar"><span>LOCAL PREVIEW · fictional data</span><nav aria-label="Preview pages">{tabs.map(([id,label])=><Link key={id} href={`?view=${id}`} aria-current={view===id?"page":undefined}>{label}</Link>)}</nav></div>{view==="upload"?<UploadPreview/>:view==="workers"?<WorkersPreview/>:view==="comments"?<CommentsPreview step={task}/>:view==="companion-demo"?<CompanionDemo/>:view==="companion"?<CompanionSetup signedIn={false} version={COMPANION_PACKAGE_VERSION}/>:view==="home"?<HomeHub name="Demo Creator" hasChannel connections={4}/>:view==="creator-plan"?<main className="content"><CreatorPlanWorkspace projectId="00000000-0000-4000-8000-000000000001" plan={{id:"00000000-0000-4000-8000-000000000099",revision:1,approved:false,payload:creatorPlanFromAnswer(workbenchFixture.initial!,workbenchFixture.initial!.results.pro)}} preview/></main>:view==="batch"?<main className="content"><p>FICTIONAL LOCAL PREVIEW · no public requests</p><BatchPublishButton projectId="00000000-0000-4000-8000-000000000001" platforms={["youtube","instagram","facebook","threads"]} preview/></main>:view==="hooks"?<HookStudio channelName="Fictional food show" dna={{languages:["Hinglish"],niche:"Food entertainment"}} dnaUpdatedAt="2026-11-02T00:00:00Z" nativeMode saved={[]} initial={empty==="1"?null:hookFixtureSaved} preview/>:view==="storage"?<StoragePreview/>:view==="discover"?<DiscoveryPreview/>:view==="analytics"?<AnalyticsPreview/>:view==="assistant"?<AIWorkbench {...workbenchFixture} initial={empty==="1"?null:workbenchFixture.initial} task={taskChoice.success?taskChoice.data:undefined}/>:view==="accounts"?<main className="connections-page"><PlatformConnections connections={connections}/></main>:<main className="content projects-page"><PageIntro eyebrow="Your workspace" title="Projects" body="Pick up a video where you left off." action={<Link href="/ideas?new=1" className="btn">New idea</Link>}/><ProjectLibrary projects={workspace.projects}/></main>}</AppShell>;
}

