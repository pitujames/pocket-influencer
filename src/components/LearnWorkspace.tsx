"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Layers, RefreshCw, ShieldCheck } from "lucide-react";
import { syncAnalyticsAction } from "@/app/actions/insights";
import type { LearningReview } from "@/domain/learning";
import { PLATFORM_LABEL, type Platform } from "@/domain/platforms";
import {advancedAnalyticsMessage} from "@/domain/analytics-status";
import {displayTime} from "@/domain/display-time";
import {InsightSyncStatus} from "./InsightSyncStatus";
import type {InsightSyncReport} from "@/domain/insight-sync";
import type {YouTubeAnalyticsSetupInfo} from "@/domain/youtube-analytics-setup";
import {YouTubeAnalyticsSetup} from "./YouTubeAnalyticsSetup";

type Snapshot = {
  id: string;
  sourceStatus: string;
  platform?: string;
  capturedAt: Date;
  metrics: {
    views?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    saves?: number;
    watchTimeSeconds?: number;
    averageViewDurationSeconds?: number;
    averageViewPercentage?: number;
    reach?: number;
  };
};

export function LearnWorkspace({
  projectId,
  projectTitle,
  snapshots,
  hasPublished,
  learning,
  syncReport,
  nativeMode=false,
  analyticsSetup,
}: {
  projectId?: string;
  projectTitle?: string;
  snapshots: Snapshot[];
  hasPublished: boolean;
  learning?: LearningReview | null;
  syncReport?:InsightSyncReport|null;
  nativeMode?:boolean;
  analyticsSetup?:YouTubeAnalyticsSetupInfo;
}) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  if (!projectId || !projectTitle || !hasPublished) {
    return (
      <section className="surface stage-empty">
        <BarChart3 size={22} />
        <h2>Real results unlock learning</h2>
        <p className="muted">CreatorCrew needs a platform-confirmed publication before it can diagnose performance or suggest DNA changes.</p>
        <Link className="btn primary" href={projectId?`/publish?project=${projectId}`:"/projects"}>{projectId?"Review publishing":"Open Project Library"}</Link>
      </section>
    );
  }

  function sync(includeAI=false) {
    if (pending) return;
    if(includeAI&&!window.confirm("Refresh metrics and request one AI experiment from your saved provider? Provider billing/quota applies. No video analysis is performed, and Channel DNA will not change."))return;
    startTransition(async () => {
      try {
      const result = await syncAnalyticsAction({ projectId,includeAI });
      setStatus(result.ok ? result.message : result.error);
      } catch {setStatus("Results sync was interrupted. Your saved results are safe; refresh before trying again.");}finally{router.refresh();}
    });
  }

  // Get the most recent snapshot per platform
  const latestByPlatform = new Map<string, Snapshot>();
  for (const item of [...snapshots].sort((a,b)=>new Date(b.capturedAt).getTime()-new Date(a.capturedAt).getTime())) {
    const key = item.platform || "unknown";
    if (!latestByPlatform.has(key)) {
      latestByPlatform.set(key, item);
    }
  }
  const platformSnapshots = Array.from(latestByPlatform.values());

  // Aggregate cross-platform metrics
  const totals = { views: 0, likes: 0, comments: 0, shares: 0 };
  const reporting = { views: 0, likes: 0, comments: 0, shares: 0 };
  let hasViews = false, hasLikes = false, hasComments = false, hasShares = false;

  for (const snap of platformSnapshots) {
    if (typeof snap.metrics.views === "number") { totals.views += snap.metrics.views; reporting.views++; hasViews = true; }
    if (typeof snap.metrics.likes === "number") { totals.likes += snap.metrics.likes; reporting.likes++; hasLikes = true; }
    if (typeof snap.metrics.comments === "number") { totals.comments += snap.metrics.comments; reporting.comments++; hasComments = true; }
    if (typeof snap.metrics.shares === "number") { totals.shares += snap.metrics.shares; reporting.shares++; hasShares = true; }
  }

  const summaryCards: Array<{ label: string; value: number; reporting: number }> = [];
  if (hasViews) summaryCards.push({ label: "Reported views", value: totals.views, reporting: reporting.views });
  if (hasLikes) summaryCards.push({ label: "Reported likes", value: totals.likes, reporting: reporting.likes });
  if (hasComments) summaryCards.push({ label: "Reported comments", value: totals.comments, reporting: reporting.comments });
  if (hasShares) summaryCards.push({ label: "Reported shares / reposts", value: totals.shares, reporting: reporting.shares });

  const latestCapture = [...snapshots].sort((a,b)=>new Date(b.capturedAt).getTime()-new Date(a.capturedAt).getTime())[0]?.capturedAt;

  return (
    <>
      <section className="learn-head">
        <div>
          <span className="eyebrow">Verified performance</span>
          <h2>{projectTitle}</h2>
          <p className="muted">Saved platform snapshots. Sync to request fresh results. Compare the same platform, format and elapsed time; these numbers do not establish what caused performance.</p>
        </div>
        <div><button className="btn" disabled={pending} onClick={()=>sync(false)}>
          <RefreshCw className={pending ? "spin" : ""} size={14} />
          {pending ? "Syncing…" : "Sync analytics"}
        </button><Link className="btn" href={`/settings/assistant?task=learn&project=${projectId}`}>Explain these results</Link><Link className="btn" href={`/settings/assistant?task=learn&project=${projectId}&assistant=meta_ai`}>Analyse with Meta AI ↗</Link></div>
      </section>

      

      {status && <p className="action-notice" role="status">{status}</p>}
      <InsightSyncStatus report={syncReport} label="Analytics"/>
      {analyticsSetup&&platformSnapshots.some(item=>item.platform==="youtube"&&item.sourceStatus.split(";advanced:")[1]==="service_disabled")&&<details className="workspace-details"><summary>YouTube watch-time unavailable · operator setup</summary><YouTubeAnalyticsSetup setup={analyticsSetup}/></details>}
      {platformSnapshots.length>0&&<section className="surface audience-strategy" aria-label="Watch, save and share results"><h3>Did people stay, save or share?</h3><div className="audience-grid">{platformSnapshots.map(item=><article key={item.id}><strong>{PLATFORM_LABEL[item.platform as Platform]??item.platform}</strong><p>Average watch: {typeof item.metrics.averageViewDurationSeconds==="number"?`${item.metrics.averageViewDurationSeconds.toLocaleString("en-IN")} seconds`:"Not reported"}</p><p>Retention: {typeof item.metrics.averageViewPercentage==="number"?`${item.metrics.averageViewPercentage.toLocaleString("en-IN")}%`:"Not reported"}</p><p>Saves: {typeof item.metrics.saves==="number"?item.metrics.saves.toLocaleString("en-IN"):"Not reported"}</p><p>Shares / reposts: {typeof item.metrics.shares==="number"?item.metrics.shares.toLocaleString("en-IN"):"Not reported"}</p><small>Captured {displayTime(item.capturedAt)} · {item.sourceStatus}</small></article>)}</div><p className="muted">Unavailable metrics are not zero. Consult native analytics where access is unavailable. A Story or caption is not credited with a result without comparative evidence.</p></section>}

      {platformSnapshots.length ? (
        <>
          {summaryCards.length > 0 && (
            <div className="metric-grid">
              {summaryCards.map(item => (
                <article className="surface" key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value.toLocaleString("en-IN")}</strong>
                  <small className="muted">{item.reporting} of {platformSnapshots.length} platforms reporting</small>
                </article>
              ))}
            </div>
          )}

          {platformSnapshots.length > 0 && (
            <details className="workspace-details"><summary>All platform metrics</summary>            <section className="platform-breakdown" style={{ marginTop: 20 }}>
              <span className="eyebrow" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <Layers size={13} /> Platform Breakdown ({platformSnapshots.length} channels)
              </span>
              <div className="metric-grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(220px, 1fr))` }}>
                {platformSnapshots.map(item => {
                  const platName = item.platform && item.platform in PLATFORM_LABEL
                    ? PLATFORM_LABEL[item.platform as Platform]
                    : item.platform || "Platform";
                  const metricsList = Object.entries(item.metrics).filter(
                    (entry): entry is [string, number] => typeof entry[1] === "number"
                  );
                  return (
                    <article className="surface" key={item.id} style={{ display: "grid", gap: 6, padding: "16px 20px" }}>
                      <span style={{ fontWeight: 600, color: "var(--foreground)", fontSize: 13 }}>{platName}</span>
                      {metricsList.map(([k, v]) => (
                        <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span className="muted">{k.replace(/([A-Z])/g, " $1")}</span>
                          <strong>{v.toLocaleString("en-IN")}</strong>
                        </div>
                      ))}
                      <small className="muted">Captured {displayTime(item.capturedAt)} · {item.sourceStatus.split(";")[0]}</small>
                      {advancedAnalyticsMessage(item.sourceStatus.split(";advanced:")[1])&&<small className="muted">{advancedAnalyticsMessage(item.sourceStatus.split(";advanced:")[1])}</small>}
                    </article>
                  );
                })}
              </div>
            </section></details>
          )}

          <section className="surface learning-note">
            <div>
              <ShieldCheck size={18} />
              <strong>{platformSnapshots.length} verified platform signal{platformSnapshots.length === 1 ? "" : "s"}</strong>
            </div>
            <p className="muted">
              {latestCapture ? `Captured ${displayTime(latestCapture)}. ` : ""}
              DNA changes remain experiments until repeated results support them.
              {" "}Totals include only reported metrics; an unavailable metric is not zero.
            </p>
          </section>

          {learning && (
            <section className="surface learning-review">
              <span className="eyebrow">Evidence review</span>
              <p className="muted">{learning.adviceSource==="ai_hypothesis"?"AI-proposed hypothesis, not a proven diagnosis.":"Evidence-only review; no AI diagnosis is being claimed."} CreatorCrew has not watched or heard this uploaded video. No audiovisual quality claim or automatic DNA change is made.</p>
              <h2>{learning.summary}</h2>
              <div className="learning-columns">
                <div>
                  <strong>What the data says</strong>
                  {learning.observed.map(item => <p key={item}>{item}</p>)}
                </div>
                <div>
                  <strong>Your next episode experiment</strong>
                  <p>{learning.nextExperiment.hypothesis}</p>
                  <p><b>Change:</b> {learning.nextExperiment.change}</p>
                  <p><b>Measure:</b> {learning.nextExperiment.measure}</p>
                </div>
              </div>
              <div className="learning-columns"><div><strong>Keep stable</strong>{learning.keep.map(item=><p key={item}>{item}</p>)}</div><div><strong>Improve next</strong>{learning.improve.map(item=><p key={item}>{item}</p>)}</div></div>
              <p className="muted">This review is shared with your next ideas, plan and community replies. Suggestions remain experiments until repeated evidence supports them.</p>
            </section>
          )}
        </>
      ) : (
        <section className="surface stage-empty">
          <ShieldCheck size={22} />
          <h2>No analytics snapshot yet</h2>
          <p className="muted">Tap Sync analytics to request the first verified result from the connected platforms.</p>
        </section>
      )}
    </>
  );
}

