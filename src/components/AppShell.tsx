"use client";

import Link from "next/link";
import {usePathname, useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";
import {ArrowRight, BarChart3, Check, ChevronDown, Clapperboard, FolderKanban, House, Lightbulb, LogOut, Menu, MessageCircle, Plus, RadioTower, Search, UploadCloud, X} from "lucide-react";
import { CreatorCrewLogo } from "@/components/CreatorCrewLogo";
import {authClient} from "@/lib/auth-client";
import {STAGES, STAGE_LABEL, type Stage} from "@/domain/workflow";
import {projectRoute} from "@/domain/project-route";
import {WORKSPACE_SECTIONS,workspaceSectionForPath,type WorkspaceSection} from "@/domain/workspace-sections";
import {CrewBot} from "./CrewBot";

export type ShellWorkspace = {
  user: {name: string; email: string; image?: string | null} | null;
  projects: Array<{id: string; title: string; stage: Stage; nextAction: string; updatedAt: string; direct?: boolean}>;
};
const baseHref: Record<Stage, string> = {foundation:"/foundation",idea:"/ideas",plan:"/plan",edit:"/edit",publish:"/publish",engage:"/engage",learn:"/learn"};
const mainLinks = [
  {href:"/", label:"Home", icon:House},
  ...WORKSPACE_SECTIONS.map(section=>({href:`/workspace/${section.id}`,label:section.shortTitle,icon:({connections:RadioTower,ideas:Lightbulb,planning:Clapperboard,publishing:MessageCircle,growth:BarChart3})[section.id]})),
];
const pageNames: Record<string, string> = {"/":"Home","/projects":"Projects","/discover":"Discover","/analytics":"Analytics","/foundation":"Channel DNA","/ideas":"Ideas","/plan":"Plan","/edit":"Edit","/publish":"Publish","/engage":"Comments","/comments":"Comments","/learn":"Learn","/handoff":"Editor handoff","/accounts":"Accounts","/settings/assistant":"Creative studio","/settings/brain":"AI settings","/settings/platforms":"Accounts","/settings/readiness":"Channel health","/settings/operations":"Setup diagnostics","/settings/storage":"Video storage"};
pageNames["/hooks"]="Hook Builder";
pageNames["/comments"]="Comments";
const isActive = (path: string, href: string) => href === "/" ? path === "/" : path === href || path.startsWith(href + "/");

export function AppShell({children, workspace, previewPath}: {children: React.ReactNode; workspace: ShellWorkspace; previewPath?: string}) {
  const actualPath = usePathname(), searchParams = useSearchParams();
  // A local fixture may change its visual selection, never authentication or routes.
  const path = process.env.NODE_ENV === "development" && previewPath ? previewPath : actualPath;
  const activePage = STAGES.find(stage => isActive(path, baseHref[stage]));
  const task=searchParams.get("task");
  const section:WorkspaceSection|undefined=path==="/settings/assistant"&&task?["plan","publish"].includes(task)?"planning":task==="engage"?"publishing":task==="learn"?"growth":"ideas":workspaceSectionForPath(path);
  const sectionInfo=WORKSPACE_SECTIONS.find(item=>item.id===section);
  const requestedProject = searchParams.get("project");
  const project = requestedProject ? workspace.projects.find(item => item.id === requestedProject) : activePage ? workspace.projects[0] : undefined;
  const stages = STAGES.filter(stage => stage !== "foundation" && !(project?.direct && (stage === "idea" || stage === "plan")));
  const stageIndex = project ? STAGES.indexOf(project.stage) : -1;
  const initials = workspace.user?.name.split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase() || "CC";
  const [searchOpen, setSearchOpen] = useState(false), [query, setQuery] = useState("");
  const matches = useMemo(() => workspace.projects.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0,6), [query, workspace.projects]);
  const href = (stage: Stage) => project && stage !== "foundation" && stage !== "idea" ? `${baseHref[stage]}?project=${project.id}` : baseHref[stage];
  const sectionHref=(base:string)=>{const params=new URLSearchParams();if(project)params.set("project",project.id);else if(searchParams.get("channel"))params.set("channel",searchParams.get("channel")!);return `${base}${params.size?`?${params}`:""}`;};
  const closeMenu = (event: React.MouseEvent) => event.currentTarget.closest("details")?.removeAttribute("open");
  const menuKey = (event: React.KeyboardEvent<HTMLElement>) => {if (event.key === "Escape") {event.currentTarget.closest("details")?.removeAttribute("open");event.currentTarget.querySelector<HTMLElement>("summary")?.focus();}};

  if ((!workspace.user && ["/", "/login", "/privacy"].includes(path)) || (process.env.NODE_ENV === "development" && actualPath === "/dev-preview/workspace-ui" && !previewPath)) return <>{children}</>;

  const workflow = <nav className="workspace-workflow" aria-label="Project workflow">{stages.map(stage => <Link key={stage} href={href(stage)} aria-current={activePage === stage ? "page" : undefined}>
    <span className={STAGES.indexOf(stage) < stageIndex ? "done" : ""}>{STAGES.indexOf(stage) < stageIndex ? <Check size={13}/> : <i/>}</span>
    {stage==="engage"?"Comments":STAGE_LABEL[stage]}{project?.stage === stage && <small>Current</small>}
  </Link>)}</nav>;

  return <div className="app shell workspace-shell">
    <a className="workspace-skip" href="#workspace-content">Skip to page content</a>
    <aside className="sidebar" aria-label="Workspace sidebar">
      <Link href={sectionHref("/")} className="brand" aria-label="Pocket Influencer Home"><CreatorCrewLogo size={34} /></Link>
      <div className="sidebar-scroll">
        <nav className="workspace-nav" aria-label="Main navigation">{mainLinks.map(item => {const Icon = item.icon; return <Link key={item.href} href={sectionHref(item.href)} aria-current={item.href==="/"?path==="/"?"page":undefined:item.href===`/workspace/${section}`?"page":undefined}><Icon size={18}/><span>{item.label}</span></Link>;})}</nav>
        {project&&path!=="/comments"&&<div className="workspace-project-section">
          <span className="workspace-nav-label">Current project</span>
          {project ? <>
            <div className="workspace-project-card"><Link className="workspace-project-title" href={projectRoute(project)} title={project.title}>{project.title}</Link><span className="workspace-stage">{STAGE_LABEL[project.stage]}</span><p>{project.nextAction}</p><Link className="workspace-continue" href={projectRoute(project)}>Continue <ArrowRight size={14}/></Link></div>
            <details className="workspace-flow-menu" key={project.id} open={Boolean(activePage && activePage !== "foundation")}><summary>Project workflow <ChevronDown size={14}/></summary>{workflow}</details>
          </> : <Link className="workspace-start" href="/ideas?new=1"><Plus size={15}/>Start a project</Link>}
        </div>}
      </div>
      <nav className="sidebar-foot workspace-settings" aria-label="Project library">
        <Link href="/projects" aria-current={isActive(path,"/projects")?"page":undefined}><FolderKanban size={16}/>My projects <small>{workspace.projects.length||""}</small></Link>
      </nav>
    </aside>
    <div className="main">
      <header className="topbar">
        <div className="workspace-location">{sectionInfo?<><Link href={sectionHref(`/workspace/${sectionInfo.id}`)}>{sectionInfo.shortTitle}</Link>{!path.startsWith("/workspace/")&&<><i>/</i><strong>{pageNames[path]||"Workspace"}</strong></>}</>:<><span>Workspace</span><i>/</i><strong>{pageNames[path] || "Pocket Influencer"}</strong></>}</div>
        <div className={`shell-search ${searchOpen ? "is-open" : ""}`} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setSearchOpen(false);}}><label className="pill search-pill"><Search size={15}/><input aria-label="Search projects" value={query} onFocus={() => setSearchOpen(true)} onChange={event => {setQuery(event.target.value);setSearchOpen(true);}} placeholder="Search projects…" onKeyDown={event => {if (event.key === "Escape") {setSearchOpen(false);event.currentTarget.blur();}}}/>{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={13}/></button>}</label>{searchOpen && query.trim() && <div className="search-results" role="region" aria-label="Project search results">{matches.length ? matches.map(item => <Link key={item.id} href={projectRoute(item)} onClick={() => setSearchOpen(false)}><strong>{item.title}</strong><small>{STAGE_LABEL[item.stage]}</small></Link>) : <span>No matching project</span>}</div>}</div>
        <div className="top-actions">
          <details className="workspace-new-menu" onKeyDown={menuKey}><summary className="btn primary"><Plus size={16}/><span>New</span><ChevronDown size={13}/></summary><div className="workspace-menu-panel"><Link href="/ideas?new=1" onClick={closeMenu}><Lightbulb size={16}/><span>Start with an idea<small>Shape your next video</small></span></Link><Link href="/edit?mode=direct" onClick={closeMenu}><UploadCloud size={16}/><span>Upload a finished video<small>Go straight to publishing</small></span></Link></div></details>
          {workspace.user ? <details className="profile-menu" onKeyDown={menuKey}><summary className="avatar" title={workspace.user.name} aria-label="Open profile menu">{initials}</summary><div className="profile-menu-panel"><header><span className="avatar small">{initials}</span><div><strong>{workspace.user.name}</strong><small>{workspace.user.email}</small></div></header><Link href="/workspace/connections" onClick={closeMenu}><RadioTower size={14}/>Connections & health</Link><Link href="/projects" onClick={closeMenu}><FolderKanban size={14}/>My projects</Link><button type="button" onClick={async () => {await authClient.signOut();window.location.assign("/login");}}><LogOut size={14}/>Log out</button></div></details> : <Link className="btn" href="/login">Sign in</Link>}
        </div>
      </header>
      <div id="workspace-content" className="workspace-content" tabIndex={-1}>{children}</div>
    </div>
    <nav className="mobile-nav workspace-mobile-nav" aria-label="Mobile navigation">{mainLinks.slice(0,3).map(item => {const Icon = item.icon; return <Link key={item.href} href={sectionHref(item.href)} aria-current={item.href==="/"?path==="/"?"page":undefined:item.href===`/workspace/${section}`?"page":undefined}><Icon size={19}/><span>{item.label}</span></Link>;})}<details className="workspace-mobile-more" onKeyDown={menuKey}><summary><Menu size={19}/><span>More</span></summary><div>{mainLinks.slice(3).map(item=>{const Icon=item.icon;return <Link href={sectionHref(item.href)} key={item.href} onClick={closeMenu}><Icon size={17}/>{item.label}</Link>;})}<Link href="/projects" onClick={closeMenu}><FolderKanban size={17}/>My projects</Link>{project && path!=="/comments" && <><p>Project workflow</p>{stages.map(stage => <Link href={href(stage)} key={stage} onClick={closeMenu}>{stage==="engage"?"Comments":STAGE_LABEL[stage]}</Link>)}</>}</div></details></nav>
    <CrewBot projects={workspace.projects} />
  </div>;
}

