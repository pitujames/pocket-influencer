import type {Stage} from "./workflow";

export const WORKSPACE_SECTIONS = [
  {id:"connections",number:"01",title:"Connections & health",shortTitle:"Connections",description:"See how your channel is doing, your latest videos and what is scheduled next.",detail:"Growth, latest results, connections & next post",tone:"blue"},
  {id:"ideas",number:"02",title:"Ideas",shortTitle:"Ideas",description:"Find a fresh idea, develop your own, or learn from the best outliers.",detail:"I need an idea · I have an idea · Best outliers",tone:"violet"},
  {id:"planning",number:"03",title:"Planning",shortTitle:"Planning",description:"Turn your chosen idea into a complete, practical video plan.",detail:"Hook, camera, story, SEO & audience participation",tone:"amber"},
  {id:"publishing",number:"04",title:"Post & engage",shortTitle:"Post & engage",description:"Upload, review, schedule and manage the conversation after release.",detail:"Publishing, calendar, replies & release status",tone:"mint"},
  {id:"growth",number:"05",title:"Learn & improve",shortTitle:"Learn & improve",description:"See what worked and use those lessons for your next video.",detail:"Results, experiments & your next content plan",tone:"rose"},
] as const;
export type WorkspaceSection = typeof WORKSPACE_SECTIONS[number]["id"];
export const workspaceSection = (value:string) => WORKSPACE_SECTIONS.find(section=>section.id===value);
export type WorkspaceTool = {title:string;description:string;href:string;project?:boolean;task?:string};
export const WORKSPACE_TOOLS:Record<WorkspaceSection,WorkspaceTool[]> = {
  connections:[
    {title:"Social accounts",description:"Instagram, YouTube, Facebook, Threads, X, Pinterest and Snapchat. Review permissions and reconnect here.",href:"/accounts"},
    {title:"My API & assistant status",description:"Review API setup and the paused Meta AI/Gemini integration. Opening this page starts no model request.",href:"/settings/assistant/companion"},
    {title:"Video storage",description:"Your private Drive master, available space and existing website copies.",href:"/settings/storage"},
    {title:"Channel DNA",description:"Your niche, audience, language, style and filming resources guide the team.",href:"/foundation"},
    {title:"API settings",description:"Review your own API provider and model. No API is activated by opening this page.",href:"/settings/brain"},
    {title:"Channel health",description:"Recent growth, latest video results and upcoming posts for each platform.",href:"/settings/readiness"},
  ],
  ideas:[
    {title:"I need an idea",description:"Start with your niche. Filter by location, platform and short or long format.",href:"/settings/assistant",task:"ideas"},
    {title:"I have an idea",description:"Bring your thought. Build the hook, opening shot and story around it.",href:"/settings/assistant",task:"hooks"},
    {title:"Best outliers in my niche",description:"Research references, direct video links and an original angle for your channel.",href:"/settings/assistant",task:"research"},
    {title:"Saved trends & outliers",description:"Reopen source evidence, comparisons and adaptations. Unverified leads stay labelled.",href:"/discover"},
    {title:"Saved ideas",description:"Return to your selected ideas and earlier research.",href:"/ideas"},
  ],
  planning:[
    {title:"Build the full plan",description:"Create the script, shots, editing direction and payoff using the selected video’s context.",href:"/settings/assistant",task:"plan",project:true},
    {title:"Hook, camera & story",description:"Shape the first seconds and how the story keeps moving.",href:"/settings/assistant",task:"hooks",project:true},
    {title:"Titles, SEO & participation",description:"Relevant keywords, platform copy and a useful reason to comment, save or share.",href:"/settings/assistant",task:"publish",project:true},
    {title:"Review the saved plan",description:"Read your chosen video’s plan, specialist briefs and approval controls.",href:"/plan",project:true},
    {title:"Edit & video versions",description:"Carry the approved plan into the edit; manage the final video and platform versions.",href:"/edit",project:true},
    {title:"Editor handoff",description:"Prepare the brief, source access and export review. Sharing needs its own supported setup.",href:"/handoff",project:true},
  ],
  publishing:[
    {title:"Upload & prepare a post",description:"Bring a finished short or long video and review each chosen destination.",href:"/edit?mode=direct"},
    {title:"Review release & schedule",description:"Copy, handles, platform versions, Story handoff and delivery receipts for this video.",href:"/publish",project:true},
    {title:"Automatic comment replies",description:"Already posted elsewhere? Pick a video, reply rules, approved links and an end time.",href:"/comments"},
    {title:"Review comments & drafts",description:"See synced comments, delivered replies and items held for your review.",href:"/engage",project:true},
    {title:"Draft replies with my AI",description:"Use saved comments with an explicitly chosen API or an existing assistant answer. Meta AI/Gemini launching is paused. Drafting does not send replies.",href:"/settings/assistant",task:"engage",project:true},
    {title:"Posting scheduler connection",description:"Check the separate cloud worker that wakes approved schedules.",href:"/settings/scheduler"},
    {title:"Reply scheduler connection",description:"Check the background connection used by enabled comment rules.",href:"/settings/automation"},
  ],
  growth:[
    {title:"All platform results",description:"Saved views, watch time, saves and shares with source dates and missing-data notices.",href:"/analytics"},
    {title:"Learn from this video",description:"Review the actual results and one measurable experiment for the next video.",href:"/learn",project:true},
    {title:"Analyse with my AI",description:"Use Channel DNA and saved results to prepare observations for the team.",href:"/settings/assistant",task:"learn",project:true},
    {title:"Plan the next idea",description:"Saved reviewed lessons travel into the next brief. Keep your Channel DNA under your control.",href:"/settings/assistant",task:"ideas"},
    {title:"Content calendar",description:"Review scheduled releases below; open each video to manage its actual schedule.",href:"#content-calendar"},
  ],
};

export function workspaceToolHref(tool:WorkspaceTool,context:{channelId?:string;projectId?:string}){
  if(tool.href.startsWith("#"))return tool.href;
  const url=new URL(tool.href,"https://creatorcrew.invalid");
  if(tool.task)url.searchParams.set("task",tool.task);
  if(context.channelId&&["/settings/assistant","/settings/storage","/settings/readiness","/analytics"].includes(url.pathname))url.searchParams.set("channel",context.channelId);
  if(tool.project&&context.projectId)url.searchParams.set("project",context.projectId);
  return url.pathname+url.search;
}

export function workspaceSectionForPath(path:string):WorkspaceSection|undefined{
  if(path.startsWith("/workspace/"))return workspaceSection(path.split("/")[2])?.id;
  if(["/accounts","/foundation","/settings/platforms","/settings/storage","/settings/readiness","/settings/operations","/settings/brain"].includes(path)||path.startsWith("/settings/assistant/"))return "connections";
  if(["/ideas","/discover","/hooks","/settings/assistant"].includes(path))return "ideas";
  if(["/plan","/edit","/handoff","/editor/handoff"].includes(path))return "planning";
  if(["/publish","/engage","/comments","/settings/scheduler","/settings/automation"].includes(path))return "publishing";
  if(["/learn","/analytics"].includes(path))return "growth";
}
export function workspaceProjectDestination(section:WorkspaceSection,stage:Stage){
  return section==="planning"?"/plan":section==="publishing"?(["engage","learn"].includes(stage)?"/engage":"/publish"):section==="growth"?"/learn":"/plan";
}
