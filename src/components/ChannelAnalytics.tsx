"use client";
import Link from "next/link";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {AlertTriangle, CheckCircle2, Clock, Sparkles, TrendingUp, Zap} from "lucide-react";
import type {loadChannelIntelligence} from "@/data/channel-intelligence";
import {refreshChannelAnalyticsAction} from "@/app/actions/channel-intelligence";
import {advancedAnalyticsMessage} from "@/domain/analytics-status";
import "./channel-intelligence.css";
import {displayTime} from "@/domain/display-time";
type Data=NonNullable<Awaited<ReturnType<typeof loadChannelIntelligence>>>;
const names={youtube:"YouTube",instagram:"Instagram",facebook:"Facebook",threads:"Threads"};
const metricLabel:Record<string,string>={views:"Views",likes:"Likes",comments:"Comments / replies",saves:"Saves",shares:"Shares",reach:"Reach",watchTimeSeconds:"Total watch time",averageViewDurationSeconds:"Average watch duration",averageViewPercentage:"Average percentage watched",subscribersGained:"Subscribers gained",reposts:"Reposts",quotes:"Quotes"};
export function ChannelAnalytics({data,preview=false}:{data:Data;preview?:boolean}){
  const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  async function refresh(){
    if(busy||preview)return;setBusy(true);setMessage("");
    try{const result=await refreshChannelAnalyticsAction({channelId:data.channel.id});setMessage("message" in result?result.message:result.error);router.refresh();}
    catch{setMessage("Sync confirmation was interrupted. Refresh to inspect saved platform results before another request.");}finally{setBusy(false);}
  }
  const audit = data.audit;

  return <main className="channel-analytics">
    <header className="analytics-intro">
      <div>
        <span className="eyebrow" style={{ color: "#00f076" }}>{data.channel.name} · MULTI-PLATFORM INTELLIGENCE</span>
        <h1>My Channel Analyzer</h1>
        <p>Cross-platform audit, retention leaks diagnosis, optimal video duration, aur AI crew brain sync.</p>
        <details className="analytics-dna-details">
          <summary>Channel DNA used for these insights</summary>
          <div className="analytics-dna">
            <strong>{data.channel.niche}</strong>
            <span>{data.channel.audience}</span>
            <span>{data.channel.languages.join(" / ")} · {data.channel.regions.join(" / ")}</span>
            <Link href="/foundation">Review my DNA →</Link>
          </div>
        </details>
      </div>
      <div className="analytics-actions">
        <button className="btn primary" disabled={busy||preview||!data.refreshProjects.length} onClick={()=>void refresh()}>
          {busy?"Syncing available analytics…":"Refresh connected analytics"}
        </button>
        <details className="analytics-refresh-details">
          <summary>Refresh usage & limits</summary>
          <small>Up to 4 recent published projects · existing provider allowance only · 15-minute cooldown. No model API, paid fallback, posts, replies or permission changes.</small>
        </details>
        <Link className="analytics-discover-link" href="/discover">Discover references →</Link>
      </div>
    </header>

    {message&&<p role="status" className="analytics-notice">{message}</p>}

    {/* 1. CHANNEL DIAGNOSTIC & MULTI-PLATFORM COMMAND CENTER */}
    {audit && (
      <section className="audit-command-center" aria-label="Channel Diagnostic Command Center">
        <div className="audit-header-bar">
          <div>
            <span className="eyebrow" style={{ color: "#00f076" }}>AI DIAGNOSTIC REPORT</span>
            <h2 className="audit-title">Channel Health & Cross-Platform Blueprint</h2>
            <p className="audit-subtitle">{audit.summary}</p>
          </div>
          <div className="audit-score-card">
            <span className="audit-score-num">{audit.healthScore}</span>
            <span className="audit-score-denom">/100</span>
            <small className="audit-score-badge">{audit.scoreLabel || "STUDIO READINESS"}</small>
            <p className="audit-score-note" style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: "4px" }}>{audit.scoreExplanation}</p>
          </div>
        </div>

        {audit.benchmarkNotice && (
          <div className="audit-benchmark-notice" style={{ background: "rgba(255, 180, 0, 0.08)", border: "1px solid rgba(255, 180, 0, 0.25)", padding: "10px 14px", borderRadius: "8px", margin: "12px 0", fontSize: "0.85rem", color: "#e2e8f0" }}>
            <span style={{ color: "#ffb400", fontWeight: 600 }}>ℹ️ Honest Evidence Notice: </span>
            {audit.benchmarkNotice}
          </div>
        )}

        {/* Multi-Platform Unified Matrix */}
        <div className="audit-platform-matrix">
          {audit.platforms.map((p) => (
            <div key={p.platform} className="audit-platform-chip">
              <div className="audit-platform-chip-head">
                <strong>{p.name}</strong>
                <span className={`audit-badge ${p.connected ? "connected" : "idle"}`}>
                  {p.connected ? "Active" : "Ready"}
                </span>
              </div>
              <div className="audit-platform-chip-body">
                <small>Ideal Format: <span>{p.bestFormat}</span></small>
                <small>Sweet-Spot: <span style={{ color: "#00f076" }}>{p.recommendedDuration}</span></small>
                <small>Prime Time: <span>{p.bestPostingWindow}</span></small>
              </div>
            </div>
          ))}
        </div>

        {/* 3 Core Diagnostic Pillars */}
        <div className="audit-pillars-grid">
          {/* 1. Kya Sahi Hai */}
          <div className="audit-pillar winning">
            <header className="audit-pillar-header">
              <span className="pillar-icon winning"><CheckCircle2 size={16} /></span>
              <h3>Kya Sahi Hai? (Winning Formula)</h3>
            </header>
            <div className="audit-pillar-content">
              {audit.strengths.map((s, idx) => (
                <div key={idx} className="audit-item">
                  <strong>{s.title}</strong>
                  <p>{s.desc}</p>
                  <span className="audit-impact-tag">{s.impact}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Kya Galat Hai */}
          <div className="audit-pillar leaks">
            <header className="audit-pillar-header">
              <span className="pillar-icon leaks"><AlertTriangle size={16} /></span>
              <h3>Kya Galat Hai? (Retention Leaks)</h3>
            </header>
            <div className="audit-pillar-content">
              {audit.leaks.map((l, idx) => (
                <div key={idx} className="audit-item">
                  <strong>{l.title}</strong>
                  <p>{l.desc}</p>
                  <span className="audit-leak-tag">{l.severity.toUpperCase()} RISK</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Kaise Sahi Karein */}
          <div className="audit-pillar prescription">
            <header className="audit-pillar-header">
              <span className="pillar-icon prescription"><Zap size={16} /></span>
              <h3>Kaise Sahi Karein? (Actionable Rules)</h3>
            </header>
            <div className="audit-pillar-content">
              {audit.fixes.map((f, idx) => (
                <div key={idx} className="audit-fix-item">
                  <span className="audit-fix-num">#{f.priority}</span>
                  <div>
                    <strong>{f.rule}</strong>
                    <p>{f.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Duration Blueprint & Posting Strategy */}
        <div className="audit-strategy-row">
          <div className="audit-duration-box">
            <header>
              <Clock size={16} style={{ color: "#00f076" }} />
              <h4>Kitne Seconds Ka Post Karein? (Duration Sweet-Spot)</h4>
            </header>
            <div className="audit-duration-grid">
              <div className="audit-duration-card">
                <small>Instagram Reel</small>
                <strong style={{ color: "#00f076" }}>{audit.optimalDuration.reels.sweetSpot}</strong>
                <span>Range: {audit.optimalDuration.reels.range}</span>
                <p>{audit.optimalDuration.reels.why}</p>
              </div>
              <div className="audit-duration-card">
                <small>YouTube Short</small>
                <strong style={{ color: "#00f076" }}>{audit.optimalDuration.shorts.sweetSpot}</strong>
                <span>Range: {audit.optimalDuration.shorts.range}</span>
                <p>{audit.optimalDuration.shorts.why}</p>
              </div>
              <div className="audit-duration-card">
                <small>Long Video</small>
                <strong style={{ color: "#00f076" }}>{audit.optimalDuration.longForm.sweetSpot}</strong>
                <span>Range: {audit.optimalDuration.longForm.range}</span>
                <p>{audit.optimalDuration.longForm.why}</p>
              </div>
            </div>
          </div>

          <div className="audit-timing-box">
            <header>
              <TrendingUp size={16} style={{ color: "#ff334b" }} />
              <h4>Posting Timing & Strategy Blueprint</h4>
            </header>
            <div className="audit-timing-details">
              <div>
                <small>LUNCH PEAK</small>
                <strong>{audit.postingStrategy.lunchPeak}</strong>
              </div>
              <div>
                <small>EVENING PRIME</small>
                <strong>{audit.postingStrategy.eveningPrime}</strong>
              </div>
              <div>
                <small>BEST DAYS</small>
                <strong>{audit.postingStrategy.bestDays.join(" · ")}</strong>
              </div>
            </div>
            <p className="audit-cadence-note">
              💡 {audit.postingStrategy.cadenceRule}
            </p>
          </div>
        </div>

        {/* 5. Agent Brain Sync Status */}
        <div className="audit-brain-sync-banner">
          <div className="sync-banner-text">
            <span className="sync-pulse-dot" />
            <div>
              <strong>AI Crew Brain Sync: Active & Enforced 🧠</strong>
              <p>Aapke saare agents (CrewBot, Hook Builder, Teleprompter, Auto-Reply Worker) ab inhi diagnosed rules aur 28s duration ko follow karte hain.</p>
            </div>
          </div>
          <div className="sync-banner-actions">
            <Link href={data.refreshProjects[0] ? `/hooks?project=${data.refreshProjects[0]}` : "/hooks"} className="btn">Test Winning Hooks →</Link>
            <Link href={data.refreshProjects[0] ? `/plan/call-sheet?project=${data.refreshProjects[0]}` : "/plan/call-sheet"} className="btn primary">Load 28s Prompter →</Link>
          </div>
        </div>
      </section>
    )}

    <div className="analytics-notice"><strong>Saved Platform Performance Details</strong><p>Aapke authenticated channels ke saved platform snapshots aur post-level verification reports neeche diye gaye hain. {data.timezoneNotice}</p></div>
    <div className="analytics-platforms">{data.platforms.map(item=><article className="analytics-platform" key={item.platform}><header><h2>{names[item.platform]}</h2><span className={`analytics-state ${item.freshness}`}>{item.connection==="connected"?"Connected · sync status below":item.connection==="needs_attention"?"Connection needs review":"Not connected"}</span></header><p>{item.publishedPosts} confirmed published records in this channel</p><dl><div><dt>Latest saved metric capture</dt><dd>{item.lastCapturedAt?displayTime(item.lastCapturedAt):"Not captured"}{item.freshness==="stale"?" · stale (>24h)":""}</dd></div><div><dt>Metrics actually available in saved snapshots</dt><dd>{item.availableMetrics.length?item.availableMetrics.filter(key=>!["durationSeconds","verticalVideo"].includes(key)).map(key=>metricLabel[key]??key).join(", "):"Unavailable—not zero"}</dd></div></dl>
      <div className="analytics-check"><strong>Latest imported public video</strong>{item.selectedVideo?<><p><Link href={`/learn?project=${item.selectedVideo.id}`}>{item.selectedVideo.title}</Link></p><p>Published: {item.selectedVideo.publishedAt?displayTime(item.selectedVideo.publishedAt):"Date unavailable"}. {item.selectedVideo.url&&<a href={item.selectedVideo.url} target="_blank" rel="noopener noreferrer">Open original video ↗</a>}</p></>:<p>No public video imported.</p>}<p>Numbers below are saved cumulative metrics for this video at the capture time, not channel-wide totals. A native account report for a chosen date range is a different scope.</p></div>
      <div className="analytics-metrics">{([['views','Views'],['saves','Saves'],['shares','Shares'],['averageViewDurationSeconds','Avg watch (s)']] as const).map(([key,label])=><div key={key}><small>{label}</small><strong>{typeof item.latestMetrics[key]==="number"?Math.round(item.latestMetrics[key]!).toLocaleString("en-IN"):"Unavailable"}</strong></div>)}</div>
      {item.lastCheck?<p className="analytics-check"><strong>Latest video sync: {item.lastCheck.status}</strong><br/>{item.lastCheck.message}<br/><small>{displayTime(item.lastCheck.checkedAt)} · this is a saved video check, not proof every report/account permission works.</small></p>:<p className="analytics-check">No saved analytics sync result yet. Refresh a confirmed video before calling this ready.</p>}
      {item.advanced&&<p className="analytics-check">{advancedAnalyticsMessage(item.advanced)??"Advanced YouTube analytics has not been checked."}</p>}
      <div className="analytics-timing"><span className="eyebrow">POSTING-TIME EVIDENCE</span><h3>{item.timing.status==="experiment"?"Two windows worth testing":"Not enough comparable data yet"}</h3><p>{item.timing.comparablePosts} comparable distinct videos</p>{item.timing.slots.map(slot=><p key={slot.hour}><strong>{String(slot.hour).padStart(2,"0")}:00–{String((slot.hour+2)%24).padStart(2,"0")}:00</strong> · {slot.posts} videos · median {Math.round(slot.medianViews).toLocaleString("en-IN")} 24h views</p>)}<p>{item.timing.reason}</p><Link className="analytics-timing-link" href="/scheduler">Find a posting window worth testing →</Link></div>
      <footer><a className="btn" href={item.nativeUrl} target="_blank" rel="noopener noreferrer">Open {names[item.platform]} analytics ↗</a>{item.latestProject&&<Link className="btn" href={`/learn?project=${item.latestProject.id}`}>Review latest video →</Link>}{item.latestProject&&<Link className="btn" href={`/settings/assistant?task=learn&project=${item.latestProject.id}&assistant=meta_ai`}>Analyse with Meta AI ↗</Link>}<Link href="/accounts">Connections & missing access →</Link></footer></article>)}</div>
    <p className="analytics-footnote">Native links may require your own sign-in and report eligibility. We do not enable APIs, accept billing, change account/security permissions or automate native dashboard access. Agents receive these saved facts and limitations; they are not continuously running background staff. Research references do not prove why another video reached more people.</p>
  </main>;
}
