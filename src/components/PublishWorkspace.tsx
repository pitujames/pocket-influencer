import Link from "next/link";
import { CalendarClock, CheckCircle2, Link2, LockKeyhole } from "lucide-react";
import type { MasterPlan } from "@/domain/contracts";
import { PLATFORM_LABEL, type Platform } from "@/domain/platforms";
import { PublishPlatformButton } from "./PublishPlatformButton";
import { BatchPublishButton } from "./BatchPublishButton";
import { CrewWorkspace } from "./CrewWorkspace";
import { CopyPackageButton } from "./CopyPackageButton";

type Connection = { platform: string; status: string };
type Publication = { platform: string; status: string; externalUrl: string | null; error: string | null; scheduledFor?:Date|null };

export function PublishWorkspace({ projectId, plan, hasVideo, pinterestCoverPathname, connections, publications }: { projectId?: string; plan?: MasterPlan | null; hasVideo: boolean; pinterestCoverPathname?: string | null; connections: Connection[]; publications: Publication[] }) {
  if (!projectId || !plan || !hasVideo) return <section className="surface publish-empty"><LockKeyhole size={22} /><h2>Complete the previous handoff</h2><p className="muted">Publish needs an approved plan and a server-confirmed final video linked to that exact plan. If an upload just finished, refresh shortly before trying another upload.</p><Link className="btn" href={projectId?`/${plan?"edit":"plan"}?project=${projectId}`:"/projects"}>{projectId?plan?"Review final video":"Review plan":"Choose a project"}</Link></section>;
  const connectionStatus = new Map(connections.map(item => [item.platform, item.status]));
  const publicationStatus = new Map(publications.map(item => [item.platform, item]));
  const batchPlatforms = plan.packages.filter(item => ["youtube", "instagram", "facebook", "threads"].includes(item.platform) && connectionStatus.get(item.platform) === "connected" && ["","draft","failed"].includes(publicationStatus.get(item.platform)?.status??"")).map(item => item.platform);
  return <>
    <section className="publish-bar"><div><span className="eyebrow"><CheckCircle2 size={12} />Ready for packaging</span><h2>{plan.selectedTitle}</h2></div><div><span className="pill">Final video attached</span><span className="pill">{plan.packages.length} native packages</span></div></section>
    <section className="publish-control"><div><strong>One review, provider-confirmed delivery</strong><p className="muted">Each destination receives its own approved package. YouTube defaults to Private in the batch so you can check it first.</p></div><BatchPublishButton projectId={projectId} platforms={batchPlatforms}/></section>
    <CrewWorkspace projectId={projectId} plan={plan} view="publish"/>
    <div className="publish-grid">{plan.packages.map(item => {
      const connected = connectionStatus.get(item.platform) === "connected";
      const post = publicationStatus.get(item.platform);
      const timing = plan.timing?.platformSlots.find(slot => slot.platform === item.platform);
      return <article className="surface publish-card" key={item.platform}>
        <header><span className="platform-name">{PLATFORM_LABEL[item.platform as Platform]}</span><span className={`connection ${connected ? "online" : ""}`}>{connected ? "Connected" : "Not connected"}</span></header>
        <h2>{item.title}</h2><div className="publish-hook"><small>OPENING HOOK</small><strong>{item.hook}</strong></div><p>{item.caption}</p>
        {item.description && <details><summary>Platform description</summary><p>{item.description}</p></details>}
        {timing&&<div className="publish-timing"><CalendarClock size={14}/><span><strong>{timing.day} · {timing.time}</strong><small>{timing.reason}</small></span></div>}
        <div className="publish-keywords">{item.keywords.slice(0,5).map(keyword=><span key={keyword}>{keyword}</span>)}</div>
        <div className="tags">{item.hashtags.map(tag => <span key={tag}>#{tag.replace(/^#/, "")}</span>)}</div>
        <footer>{item.platform==="snapchat"?<CopyPackageButton item={item}/>:connected
          ? <PublishPlatformButton projectId={projectId} platform={item.platform} publicationStatus={post?.status} published={post?.status === "published"} publishedUrl={post?.externalUrl} scheduledFor={post?.status==="scheduled"?post.scheduledFor?.toISOString():undefined} pinterestCoverPathname={pinterestCoverPathname} />
          : <Link className="btn" href="/settings/platforms"><Link2 size={15} />Connect {PLATFORM_LABEL[item.platform as Platform]}</Link>}
          {(post?.status === "failed" || post?.status === "needs_review") && post.error && <p className="publish-message">{post.error}</p>}
          {item.platform!=="snapchat"&&!connected&&<CopyPackageButton item={item}/>}
        </footer>
      </article>;
    })}</div>
    <p className="publish-truth">Nothing is posted until you review it and explicitly confirm. Failed platform calls are never shown as success.</p>
  </>;
}
