"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { Bell, CalendarClock, Check, CheckCircle2, Clapperboard, Copy, FileText, LoaderCircle, MessageCircle, Pencil, SearchCheck, Sparkles, Tv, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { approvePlanAction, enhancePlanAction, generatePlanAction, updatePlanAction, upgradePackagingAction } from "@/app/actions/plan";
import type { MasterPlan } from "@/domain/contracts";
import { PLATFORM_LABEL } from "@/domain/platforms";
import { CrewWorkspace } from "./CrewWorkspace";
import { AudienceStrategy } from "./AudienceStrategy";
import {alignCrewAction} from "@/app/actions/crew";
import {AssistantHandoff} from "@/components/AssistantHandoff";
import {EngagementWritingReview} from "@/components/EngagementWritingReview";
import {engagementBriefLines} from "@/domain/engagement-writing";
import {displaySchedule} from "@/domain/display-time";

export function PlanWorkspace({ projectId, artifactId, title, plan, approved = false, assistantMode = false }: {
  projectId?: string;
  artifactId?: string | null;
  title?: string;
  plan?: MasterPlan | null;
  approved?: boolean;
  assistantMode?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const [editing, setEditing] = useState(false);
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [packagingBusy, setPackagingBusy] = useState(false);
  const [fontSize, setFontSize] = useState<"normal" | "large" | "huge">("large");
  const [editedTitle, setEditedTitle] = useState(plan?.selectedTitle ?? "");
  const [editedHook, setEditedHook] = useState(plan?.selectedHook ?? "");
  const [editedScript, setEditedScript] = useState(plan?.script ?? []);
  const router = useRouter();
  useEffect(()=>{
    if(!teleprompterOpen)return;
    const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setTeleprompterOpen(false);};
    window.addEventListener("keydown",close);
    return()=>window.removeEventListener("keydown",close);
  },[teleprompterOpen]);

  async function finishTeam(savedArtifactId:string){
    if(!projectId)return;
    if(assistantMode){setMessage("Saved draft preserved. Complete any creative changes in your own assistant; no API team request was started.");router.refresh();return;}
    setMessage("Story and platform packages saved. Your specialists are completing the team brief…");
    try{
      const team=await alignCrewAction({projectId,artifactId:savedArtifactId});
      setMessage(team.ok?"":team.error??"Story saved. Retry the team brief below.");
    }catch{setMessage("Story saved. Team request was interrupted; retry the team brief below.");}
    finally{router.refresh();}
  }

  async function generate() {
    if (!projectId || busy || enhancing || packagingBusy || assistantMode) return;
    setBusy(true); setMessage("");
    try {
      const result = await generatePlanAction({ projectId });
      if (!result.ok) return setMessage(result.error);
      await finishTeam(result.artifactId);
    } catch { setMessage("The plan request was interrupted. Retry without losing your project."); }
    finally { setBusy(false); }
  }

  async function approve() {
    if (!projectId || busy || enhancing || packagingBusy) return;
    setBusy(true); setMessage("");
    try {
      const result = await approvePlanAction({ projectId, artifactId });
      if (!result.ok) return setMessage(result.error);
      router.push(`/edit?project=${projectId}`);
      router.refresh();
    } catch { setMessage("Approval was interrupted. Nothing was published; please retry."); }
    finally { setBusy(false); }
  }

  async function saveEdits() {
    if (!projectId || busy || enhancing || packagingBusy) return;
    setBusy(true); setMessage("");
    try {
      const result = await updatePlanAction({ projectId, artifactId, selectedTitle: editedTitle, selectedHook: editedHook, script: editedScript });
      if (!result.ok) return setMessage(result.error);
      setEditing(false);
      await finishTeam(result.artifactId);
    } catch { setMessage("Your edits could not be saved. They remain on this screen; retry when ready."); }
    finally { setBusy(false); }
  }

  function resetEdits() {
    setEditedTitle(plan?.selectedTitle ?? "");
    setEditedHook(plan?.selectedHook ?? "");
    setEditedScript(plan?.script ?? []);
    setEditing(false); setMessage("");
  }

  function startEdits() {
    setEditedTitle(plan?.selectedTitle ?? "");
    setEditedHook(plan?.selectedHook ?? "");
    setEditedScript(plan?.script ?? []);
    setMessage(""); setEditing(true);
  }

  function changeHook(value:string) {
    setEditedHook(value);
    setEditedScript(items=>items.map((item,index)=>index===0?{...item,dialogue:value}:item));
  }

  function changeDialogue(index:number,value:string) {
    if(index===0){changeHook(value);return;}
    setEditedScript(items=>items.map((item,itemIndex)=>itemIndex===index?{...item,dialogue:value}:item));
  }

  async function copyTeleprompterText() {
    if (!plan) return;
    const lines = [
      `TITLE: ${plan.selectedTitle}`,
      `HOOK: ${plan.selectedHook}`,
      "",
      ...plan.script.map((beat, i) => `[${beat.time}] ${beat.dialogue}`),
    ].join("\n\n");
    try { await navigator.clipboard.writeText(lines); setCopyNotice("Teleprompter text copied to clipboard!"); }
    catch { setCopyNotice("Copy was blocked. Select the script text to copy it manually."); }
    setTimeout(() => setCopyNotice(""), 3000);
  }

  async function copyProductionBrief() {
    if (!plan) return;
    const markdown = [
      `# ${plan.selectedTitle}`,
      `**Creative Promise:** ${plan.promise}`,
      `**Language:** ${plan.language}`,
      "",
      `## Opening Hook`,
      `> ${plan.selectedHook}`,
      "",
      `## Spoken Script & Story Beats`,
      ...plan.script.map((beat, i) => `### Beat ${i + 1} (${beat.time})\n- **Dialogue:** "${beat.dialogue}"\n- **Visual:** ${beat.visual}`),
      "",
      `## Shot List & Camera Direction`,
      ...plan.shoot.map(s => `* [Shot ${s.order}] **${s.shot}** | Camera: ${s.camera} | Audio: ${s.audio} | Purpose: ${s.purpose}`),
      "",
      `## Edit & Post-Production Direction`,
      `- **Pacing:** ${plan.edit.pacing}`,
      `- **Subtitles:** ${plan.edit.subtitles}`,
      `- **Music:** ${plan.edit.music}`,
      `- **SFX:** ${plan.edit.sfx?.join(", ") || "None"}`,
      "",
      ...engagementBriefLines(plan.engagement),
      `## Native Platform Packages`,
      ...(plan.crew ? [
        `## Manager — Next Move\n${plan.crew.manager.nextMove}`,
        ...plan.crew.manager.checkpoints.map(item=>`- ${item.owner}: ${item.action}\n  Done when: ${item.doneWhen}`),
        `## Growth Experiment\n${plan.crew.strategy.experiment.hypothesis}\nTry: ${plan.crew.strategy.experiment.change}\nMeasure: ${plan.crew.strategy.experiment.measure}\n${plan.crew.strategy.experiment.comparison}`,
        `## Thumbnail\n${plan.crew.strategy.thumbnail.frame}\nText: ${plan.crew.strategy.thumbnail.text}`,
        `## Director`,...plan.crew.director.beats.map(item=>`Beat ${item.beat+1}: ${item.action}\nCamera: ${item.camera}\nAudio: ${item.audio}`),
        `## Editor`,...plan.crew.editor.beats.map(item=>`Beat ${item.beat+1}: Keep ${item.keep}\nCut: ${item.cut}\nSound: ${item.sound}\nText: ${item.screenText}\nAttention: ${item.attentionRisk}`),
        `## Release Sequence`,...plan.crew.manager.distribution.map(item=>`${item.platform} ${item.format}: ${item.cut}\nWhen: ${item.when} (${item.timingBasis})`),
      ] : []),
      ...plan.packages.map(p => `### ${PLATFORM_LABEL[p.platform]}\n- **Title:** ${p.title}\n- **Caption:** ${p.caption}\n- **CTA:** ${p.cta}\n- **Tags:** ${p.hashtags.map(t => `#${t.replace(/^#/, "")}`).join(" ")}`),
    ].join("\n");
    try { await navigator.clipboard.writeText(markdown); setCopyNotice("Complete Production Brief copied (Markdown)!"); }
    catch { setCopyNotice("Copy was blocked. Select the production brief to copy it manually."); }
    setTimeout(() => setCopyNotice(""), 3000);
  }

  async function addGrowthLayer() {
    if (!projectId || enhancing || busy || packagingBusy) return;
    setEnhancing(true); setMessage("");
    try {
      const result = await enhancePlanAction({ projectId, artifactId });
      if (!result.ok) return setMessage(result.error);
      router.refresh();
    } catch { setMessage("The growth layer was interrupted. Your original plan is safe—retry."); }
    finally { setEnhancing(false); }
  }

  async function upgradePackaging() {
    if (!projectId || packagingBusy || busy || enhancing) return;
    setPackagingBusy(true); setMessage("");
    try {
      const result = await upgradePackagingAction({ projectId, artifactId });
      if (!result.ok) return setMessage(result.error);
      await finishTeam(result.artifactId);
    } catch { setMessage("Packaging upgrade was interrupted. Your current plan is safe—retry."); }
    finally { setPackagingBusy(false); }
  }

  function addDailyReminder() {
    if (!plan?.timing) return;
    const escape = (value: string) => value.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const [hours, minutes] = plan.timing.dailyReminder.time.split(":").map(Number);
    const start = new Date(); start.setHours(Number.isFinite(hours) ? hours : 9, Number.isFinite(minutes) ? minutes : 0, 0, 0); if (start <= new Date()) start.setDate(start.getDate() + 1);
    const end = new Date(plan.timing.publishBy);
    const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CreatorCrew//Plan Reminder//EN","BEGIN:VEVENT",`UID:${crypto.randomUUID()}@creatorcrew`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(start)}`,`RRULE:FREQ=DAILY;UNTIL=${stamp(end)}`,`SUMMARY:${escape(`CreatorCrew · ${plan.selectedTitle}`)}`,`DESCRIPTION:${escape(plan.timing.dailyReminder.message)}`,"BEGIN:VALARM","TRIGGER:-PT10M","ACTION:DISPLAY",`DESCRIPTION:${escape(plan.timing.dailyReminder.message)}`,"END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "creatorcrew-daily-reminder.ics"; link.click(); URL.revokeObjectURL(url); setCopyNotice("Daily calendar reminder ready to add."); setTimeout(() => setCopyNotice(""), 3000);
  }

  if (!projectId) return <section className="surface plan-empty"><Sparkles size={22} /><h2>Select an idea first</h2><p className="muted">Your coordinated team starts only after an idea is attached to a real project.</p><Link className="btn primary" href="/ideas">Find or add an idea</Link></section>;
  if (!plan) return <>{assistantMode&&<AssistantHandoff task="plan" projectId={projectId}/>}<section className="surface plan-empty"><span className="eyebrow">Selected project</span><h2>{title}</h2><p className="muted">{assistantMode?"Your project is saved. Build its complete private plan in your own assistant, then refresh this page to review it. Nothing is published by saving a plan.":"Your strategist, writer, director, editor, SEO lead and platform leads are ready to build one aligned plan."}</p>{assistantMode?<Link className="btn primary" href={`/settings/assistant?task=plan&project=${projectId}#assistant-task`}>Develop with Companion</Link>:<button className="btn primary" onClick={() => void generate()} disabled={busy}>{busy ? <><LoaderCircle className="spin" size={16} />Your team is building…</> : <><Sparkles size={16} />Build coordinated plan</>}</button>}{message && <p className="form-message" role="alert">{message}</p>}</section></>;

  const fontSizes = {
    normal: { fontSize: "16px", lineHeight: "1.6" },
    large: { fontSize: "22px", lineHeight: "1.7" },
    huge: { fontSize: "30px", lineHeight: "1.8" },
  };

  return <>
    {assistantMode&&<AssistantHandoff task="plan" projectId={projectId}/>}
    <div className="plan-summary">
      <div>
        <span className="eyebrow"><CheckCircle2 size={12} />{approved ? "Approved plan" : plan.teamPending ? "Story saved · team brief pending" : plan.reviewWarnings?.length ? "Draft · review notes" : "Team aligned"}</span>
        <h2>{plan.selectedTitle}</h2>
        <p>{plan.promise}</p>
      </div>
      <div className="plan-actions">
        <button className="btn" onClick={() => setTeleprompterOpen(true)} title="Open full-screen teleprompter reading view">
          <Tv size={14} /> Teleprompter
        </button>
        <button className="btn" onClick={copyProductionBrief} title="Copy full production brief as Markdown">
          <FileText size={14} /> Export Brief
        </button>
        {assistantMode?<Link className="btn" href={`/settings/assistant?task=plan&project=${projectId}#assistant-task`}><Pencil size={14}/>Revise with Companion</Link>:<button className="btn" disabled={busy} onClick={startEdits}>
          <Pencil size={14} /> Edit plan
        </button>}
        {approved ? (
          <button className="btn primary" onClick={() => router.push(`/edit?project=${projectId}`)}>Continue to Edit</button>
        ) : (
          <button className="btn primary" disabled={busy||plan.teamPending} onClick={() => void approve()}>
            {busy ? <><LoaderCircle className="spin" size={15} />Saving…</> : <>Approve & continue to Edit</>}
          </button>
        )}
      </div>
    </div>

    {copyNotice && <p className="action-notice" role="status" style={{ margin: "10px 0", background: "rgba(100,200,100,0.1)", color: "#74d99f", padding: "8px 14px", borderRadius: 8 }}><Check size={14} style={{ display: "inline", marginRight: 6 }} />{copyNotice}</p>}
    {message && <p className="form-message" role="alert">{message}</p>}
    {!!plan.reviewWarnings?.length && <details className="surface" style={{padding:16,marginBottom:20}}>
      <summary>Editorial review · {plan.reviewWarnings.length} notes before publishing</summary>
      <p>The complete plan is saved. These copy-polish notes do not block filming; review them before approving publishing copy.</p>
      <ul>{plan.reviewWarnings.map((note,index)=><li key={index}>{note}</li>)}</ul>
    </details>}

    <AudienceStrategy plan={plan}/>
    {plan.teamPending?<CrewWorkspace projectId={projectId} artifactId={artifactId} plan={plan} assistantMode={assistantMode}/>:<details className="surface journey-details"><summary>View the specialist team brief</summary><CrewWorkspace projectId={projectId} artifactId={artifactId} plan={plan} assistantMode={assistantMode}/></details>}
    {teleprompterOpen && (
      <div className="teleprompter-modal" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(10, 11, 14, 0.98)", backdropFilter: "blur(10px)", color: "#f0f2f5", display: "flex", flexDirection: "column", padding: "24px 32px" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Tv size={20} color="#a78bfa" />
            <strong style={{ fontSize: 18 }}>Teleprompter Mode</strong>
            <span style={{ fontSize: 13, color: "#888" }}>· Press Esc or close when done filming</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.06)", padding: 4, borderRadius: 8 }}>
              {(["normal", "large", "huge"] as const).map(size => (
                <button key={size} className="btn" style={{ padding: "4px 10px", fontSize: 12, height: "auto", background: fontSize === size ? "rgba(255,255,255,0.2)" : "transparent" }} onClick={() => setFontSize(size)}>
                  {size.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="btn" onClick={copyTeleprompterText}><Copy size={14} /> Copy text</button>
            <button className="icon-btn" aria-label="Close teleprompter" onClick={() => setTeleprompterOpen(false)}><X size={20} /></button>
          </div>
        </header>
        <div style={{ flex: 1, overflowY: "auto", maxWidth: 840, margin: "0 auto", width: "100%", padding: "40px 20px" }}>
          <div style={{ marginBottom: 36, padding: "18px 24px", background: "rgba(167, 139, 250, 0.08)", borderLeft: "3px solid #a78bfa", borderRadius: 8 }}>
            <span style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "#a78bfa", fontWeight: 700 }}>Opening Hook</span>
            <p style={{ margin: "8px 0 0", ...fontSizes[fontSize], fontWeight: 600, color: "#fff" }}>{plan.selectedHook}</p>
          </div>
          <div style={{ display: "grid", gap: 32 }}>
            {plan.script.map((beat, index) => (
              <div key={index} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13, color: "#a78bfa" }}>
                  <span>BEAT {index + 1}</span>
                  <span>{beat.time}</span>
                </div>
                <p style={{ margin: "0 0 10px", ...fontSizes[fontSize], color: "#f3f4f6" }}>{beat.dialogue}</p>
                <small style={{ display: "block", color: "#9ca3af", fontStyle: "italic", fontSize: 14 }}>Visual cue: {beat.visual}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    )}

    {editing && <section className="surface plan-editor" aria-label="Edit your plan"><header><div><span className="eyebrow">Your final say</span><h2>Edit title, hook & script</h2></div><button className="icon-btn" aria-label="Close editor" onClick={resetEdits}><X size={17} /></button></header><label>Master title<input className="input" value={editedTitle} onChange={event => setEditedTitle(event.target.value)} /></label><div className="quick-options">{plan.titleOptions.map(option => <button type="button" key={option} onClick={() => setEditedTitle(option)}>{option}</button>)}</div><label>Opening hook<textarea className="input" rows={3} value={editedHook} onChange={event => changeHook(event.target.value)} /></label><div className="quick-options">{plan.hookOptions.map(option => <button type="button" key={option} onClick={() => changeHook(option)}>{option}</button>)}</div><div className="script-editor"><span className="eyebrow">Spoken story</span>{editedScript.map((beat, index) => <article key={index}><input aria-label={`Beat ${index + 1} time`} value={beat.time} onChange={event => setEditedScript(items => items.map((item, itemIndex) => itemIndex === index ? { ...item, time: event.target.value } : item))} /><textarea aria-label={`Beat ${index + 1} dialogue`} rows={2} value={beat.dialogue} onChange={event => changeDialogue(index,event.target.value)} /><textarea aria-label={`Beat ${index + 1} visual`} rows={2} value={beat.visual} onChange={event => setEditedScript(items => items.map((item, itemIndex) => itemIndex === index ? { ...item, visual: event.target.value } : item))} /></article>)}</div><footer><button className="btn" onClick={resetEdits}>Cancel</button><button className="btn primary" disabled={busy} onClick={() => void saveEdits()}>{busy ? <><LoaderCircle className="spin" size={15} />Re-aligning team…</> : <>Save & re-align packages</>}</button></footer></section>}
    <div className="plan-columns"><section className="surface"><span className="step-number">01 · CREATIVE</span><h2>Story viewers will finish</h2><div className="choice"><small>OPENING HOOK</small><strong>{plan.selectedHook}</strong></div><div className="timeline">{plan.script.map((beat, index) => <article key={`${beat.time}-${index}`}><time>{beat.time}</time><div><strong>{beat.dialogue}</strong><p>{beat.visual}</p></div></article>)}</div></section><section className="surface"><span className="step-number">02 · PRE-SHOOT</span><h2>Capture only what the edit needs</h2><div className="shot-list">{plan.shoot.map(shot => <article key={shot.order}><span>{String(shot.order).padStart(2, "0")}</span><div><strong>{shot.shot}</strong><p>{shot.camera} · {shot.audio}</p><small>{shot.purpose}</small></div></article>)}</div><div className="edit-note"><Clapperboard size={17} /><div><strong>Edit direction</strong><p>{plan.edit.pacing} · {plan.edit.subtitles} · {plan.edit.music}</p></div></div></section></div>
    {plan.timing && plan.seo && plan.engagement ? <section className="plan-growth-grid" aria-label="Growth strategy">
      <article className="surface growth-card timing-card"><header><span><CalendarClock size={17}/></span><div><small>TIMING & TREND WINDOW</small><h2>{plan.timing.trendStatus === "unknown" ? "Timing opportunity" : `${plan.timing.trendStatus} opportunity`}</h2></div><em>{plan.timing.confidence} confidence</em></header><p>{plan.timing.trendReason}</p><div className="timing-focus"><span><small>RECOMMENDED</small><strong>{displaySchedule(plan.timing.recommendedPublishAt,plan.timing.timezone)}</strong></span><span><small>PUBLISH BY</small><strong>{displaySchedule(plan.timing.publishBy,plan.timing.timezone)}</strong></span></div><small className="basis-note">{plan.timing.basisLabel}</small><details><summary>Six platform timings</summary>{plan.timing.platformSlots.map(slot=><div className="platform-slot" key={slot.platform}><strong>{PLATFORM_LABEL[slot.platform]}</strong><span>{slot.day} · {slot.time}</span><small>{slot.reason}</small></div>)}</details><button className="btn reminder-btn" onClick={addDailyReminder}><Bell size={14}/>Add daily reminder</button></article>
      <article className="surface growth-card seo-card"><header><span><SearchCheck size={17}/></span><div><small>SEO & BRAND GROWTH</small><h2>{plan.seo.primaryKeyword}</h2></div></header><p>{plan.seo.searchIntent}</p><div className="keyword-stack">{plan.seo.keywordPlan.map(item=><span key={`${item.role}-${item.keyword}`} className={`keyword ${item.role}`}><small>{item.role}</small>{item.keyword}</span>)}</div><div className="brand-memory"><small>BRAND MEMORY</small><strong>{plan.seo.seriesName}</strong><span>{plan.seo.brandedHashtags.map(tag=>tag.startsWith("#")?tag:`#${tag}`).join("  ")}</span><p>{plan.seo.usageRule}</p></div></article>
      <article className="surface growth-card engagement-card"><header><span><MessageCircle size={17}/></span><div><small>ENGAGEMENT LOOP</small><h2>Script → Engage handoff</h2></div><em>Draft only</em></header><blockquote>“{plan.engagement.scriptLine}”</blockquote><small>{plan.engagement.scriptPlacement} · {plan.engagement.intent}</small><div className="signal-list">{plan.engagement.matchSignals.map(signal=><span key={signal}>{signal}</span>)}</div><div className="reply-brief"><small>REPLY GOAL</small><p>{plan.engagement.replyGoal}</p><strong>Example: {plan.engagement.sampleReply}</strong></div><p className="dm-guidance">DM: {plan.engagement.dmGuidance}</p>{plan.engagement.writing&&<EngagementWritingReview writing={plan.engagement.writing}/>}</article>
    </section> : <section className="surface growth-upgrade"><div><span className="eyebrow">Growth layer</span><h2>Add timing, SEO/brand and engagement handoff</h2><p className="muted">Your title, hook, script and shoot plan stay unchanged.</p></div>{assistantMode?<Link className="btn" href={`/settings/assistant?task=plan&project=${projectId}#assistant-task`}>Develop with Companion</Link>:<button className="btn primary" disabled={enhancing} onClick={() => void addGrowthLayer()}>{enhancing?<><LoaderCircle className="spin" size={15}/>Your growth team is aligning…</>:<><Sparkles size={15}/>Add growth layer</>}</button>}</section>}
    <section className="surface package-row"><div className="package-heading"><div><span className="eyebrow">Platform handoff</span><h2>One story, six native packages</h2></div>{assistantMode?<Link className="btn" href={`/settings/assistant?task=plan&project=${projectId}#assistant-task`}>Review with Companion</Link>:<button className="btn" disabled={packagingBusy} onClick={() => void upgradePackaging()}>{packagingBusy?<><LoaderCircle className="spin" size={14}/>Packaging team working…</>:<><Sparkles size={14}/>Upgrade packaging</>}</button>}</div><div className="package-previews">{plan.packages.map(item => <details key={item.platform}><summary>{PLATFORM_LABEL[item.platform]}</summary><span className="package-label">TITLE / HEADLINE</span><strong>{item.title}</strong><span className="package-label">OPENING HOOK</span><p>{item.hook}</p><span className="package-label">CAPTION</span><p>{item.caption}</p>{item.description&&<><span className="package-label">DESCRIPTION</span><p>{item.description}</p></>}<span className="package-label">CTA</span><small>{item.cta}</small><span className="package-label">KEYWORDS</span><div className="package-keywords">{item.keywords.slice(0,5).map(keyword=><span key={keyword}>{keyword}</span>)}</div><span className="package-label">HASHTAGS</span><div className="package-keywords">{item.hashtags.slice(0,6).map(tag=><span key={tag}>{tag.startsWith("#")?tag:`#${tag}`}</span>)}</div></details>)}</div></section>
  </>;
}
