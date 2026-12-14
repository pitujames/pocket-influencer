"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, Bookmark, Check,
  ChevronDown, CircleHelp, Fingerprint, GripVertical, Layers3, LoaderCircle,
  MapPin, Plus, Radar, RefreshCw, Search, SlidersHorizontal, Sparkles, X,
} from "lucide-react";
import { createOwnIdeaProjectAction, selectRadarIdeaAction } from "@/app/actions/projects";
import { shapeOwnIdeaAction,type IdeaDirection } from "@/app/actions/idea-lab";
import { refreshRadarAction } from "@/app/actions/radar";
import { CreatorSetupPath } from "@/components/CreatorSetupPath";
import type { RadarWorkspaceData } from "@/data/radar";
import { parseLocalDeadline, validEvidenceUrl, type SelectedIdea } from "@/domain/idea-selection";
import { PLATFORM_LABEL, PLATFORMS, type Platform } from "@/domain/platforms";
import { RESEARCH_SOURCE_LABEL } from "@/research/types";
import { STAGE_LABEL } from "@/domain/workflow";
import type { RadarArtifact } from "@/domain/radar";
import { summarizePlayableGame } from "@/radar/game-summary";
import { RADAR_BATCH_LIMIT, radarBatchCapacity, radarPage } from "@/radar/capacity";
import {hasFreshEvidence} from "@/domain/evidence-freshness";
import {needsIdeaReview} from "@/domain/idea-quality";
import {IdeaShootBrief} from "@/components/IdeaShootBrief";
import {AssistantHandoff} from "@/components/AssistantHandoff";
import {displayDate} from "@/domain/display-time";

type Candidate = RadarArtifact["candidates"][number];
const originLabel: Record<Candidate["origin"], string> = { trend_backed: "Trend-backed", ai_original: "AI Original", evergreen: "Evergreen", outlier: "Outlier" };
const queueLabel: Record<Candidate["queue"], string> = { shoot_now: "Shoot now", build_next: "Build next", anytime: "Anytime" };
const venueLabel = { viral_now: "VIRAL NOW", rising_local: "RISING LOCALLY", popular_spot: "POPULAR SPOT", verified_place: "VERIFIED PLACE" } as const;
const dragType = "application/x-creatorcrew-idea";
const routes = { foundation: "/foundation", idea: "/plan", plan: "/plan", edit: "/edit", publish: "/publish", engage: "/engage", learn: "/learn" };

function compactLead(value:string,max=120){
  const clean=value.trim().replace(/\s+/g," ");
  const protectedText=clean.replace(/\b(vs|mr|mrs|ms|dr)\./gi,"$1∯");
  const firstSentence=(protectedText.match(/^.*?[.!?](?=\s|$)/)?.[0]??protectedText).replaceAll("∯",".");
  const candidate=firstSentence.length<=max?firstSentence:clean;
  if(candidate.length<=max)return candidate;
  const clipped=candidate.slice(0,max+1).replace(/\s+\S*$/,"").replace(/[,:;\s]+$/,"");
  return `${clipped}…`;
}

async function withClientDeadline<T>(promise:Promise<T>,milliseconds:number){
  let timer:number|undefined;
  try{return await Promise.race<T>([promise,new Promise<T>((_,reject)=>{timer=window.setTimeout(()=>reject(new Error("client-deadline")),milliseconds)})]);}
  finally{if(timer!==undefined)window.clearTimeout(timer);}
}

function RadarArtwork() {
  return <div className="radar-artwork" aria-hidden="true">
    <div className="radar-orbit orbit-one" /><div className="radar-orbit orbit-two" /><div className="radar-orbit orbit-three" />
    <div className="radar-axis horizontal" /><div className="radar-axis vertical" />
    <span className="radar-signal signal-one" /><span className="radar-signal signal-two" />
    <div className="radar-core"><Radar size={32} strokeWidth={1.2} /></div>
    <span className="orbit-label label-one"><Fingerprint size={13} /> Your DNA</span>
    <span className="orbit-label label-two"><Sparkles size={13} /> New possibilities</span>
  </div>;
}

export function IdeaWorkspace({ selectedIdeas, radar, openComposer: openComposerOnLoad = false, initialIdea = "", initialTitle = "", assistantMode = false }: { selectedIdeas: SelectedIdea[]; radar: RadarWorkspaceData; openComposer?: boolean; initialIdea?: string; initialTitle?: string; assistantMode?: boolean }) {
  const router = useRouter();
  const foodChallenge=Boolean(radar.channel?.foodChallenge);
  const reviewNeeded=(radar.run?.payload.candidates??[]).some(card=>needsIdeaReview(card,foodChallenge));
  const [saved, setSaved] = useState(selectedIdeas);
  const [filter, setFilter] = useState<Platform | "all">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("fit");
  const [deadline, setDeadline] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [visibleCount, setVisibleCount] = useState(RADAR_BATCH_LIMIT);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [ownIdea, setOwnIdea] = useState(initialIdea);
  const [workingTitle, setWorkingTitle] = useState(initialTitle);
  const [ideaDirections,setIdeaDirections]=useState<IdeaDirection[]>([]);
  const [selectedDirection,setSelectedDirection]=useState<IdeaDirection|null>(null);
  const [ideaLabBusy,setIdeaLabBusy]=useState(false);
  const [formError, setFormError] = useState("");
  const [analysis, setAnalysis] = useState<Candidate | null>(null);
  const [clock, setClock] = useState(() => radar.run ? Date.parse(radar.run.payload.generatedAt) : 0);
  const composer = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLDialogElement>(null);
  const requestId = useRef("");
  const selecting = useRef(false);

  useEffect(() => setSaved(selectedIdeas), [selectedIdeas]);
  useEffect(() => setVisibleCount(RADAR_BATCH_LIMIT), [radar.run?.id, filter, query, sort]);
  useEffect(() => {
    if (analysis) detail.current?.showModal();
  }, [analysis]);
  useEffect(() => {
    if (openComposerOnLoad) {
      if (initialIdea) setOwnIdea(initialIdea);
      if (initialTitle) setWorkingTitle(initialTitle);
      requestId.current ||= crypto.randomUUID();
      composer.current?.showModal();
    }
  }, [openComposerOnLoad, initialIdea, initialTitle]);
  useEffect(() => {
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [radar.run?.payload.generatedAt]);

  const sources = useMemo(() => new Map(radar.evidence.map(item => [item.id, item.payload])), [radar.evidence]);
  const selectedKeys = new Set(saved.map(item => item.sourceKey));
  const candidates = (radar.run?.payload.candidates ?? []).filter(item =>
    (filter === "all" || item.platforms.includes(filter)) &&
    [item.idea, item.format, item.dnaFit, item.audienceNeed, item.opportunityGap, item.angle].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase()),
  ).toSorted((a, b) => sort === "fit" ? b.score - a.score : a.idea.localeCompare(b.idea));
  const page = radarPage(candidates, visibleCount);
  const freshCapacity = radarBatchCapacity(radar.run?.payload.candidates.length ?? 0, true);
  const canResearchMore = filter === "all" && !query.trim() && freshCapacity > 0;
  const sourceReports=radar.run?.payload.research?.sources;
  const sourceCount = sourceReports?sourceReports.filter(item=>item.count>0).length:new Set(radar.evidence.map(item => item.payload.platform)).size;
  const backedIdeaCount=(radar.run?.payload.candidates??[]).filter(item=>item.sourceIds.length>0).length;
  const evidenceCounts = radar.evidence.reduce<Record<string,number>>((counts,item)=>{counts[item.payload.platform]=(counts[item.payload.platform]??0)+1;return counts},{});
  const availableSources = radar.health.filter(item => item.status === "available").map(item => RESEARCH_SOURCE_LABEL[item.platform]);
  const checkedSourceCount=sourceReports?.filter(item=>item.status==="available").length??availableSources.length;
  const ready = !assistantMode && radar.signedIn && Boolean(radar.channel) && radar.brainReady && radar.health.some(item => item.status === "available");
  const showSetup = !ready && !radar.run;
  const setupHref = !radar.signedIn ? "/login" : !radar.channel ? "/foundation" : assistantMode ? "/settings/assistant?task=ideas#assistant-task" : !radar.brainReady ? "/settings/brain" : "/settings/platforms";
  const setupLabel = !radar.signedIn ? "Sign in to start" : !radar.channel ? "Build your DNA" : assistantMode ? "Create with Companion" : !radar.brainReady ? "Connect your AI Brain" : "Set up research sources";
  const generatedAgo=radar.run?(()=>{const minutes=Math.max(0,Math.round((clock-Date.parse(radar.run!.payload.generatedAt))/60_000));return minutes<1?"Updated just now":minutes<60?`Updated ${minutes} min ago`:`Updated ${Math.floor(minutes/60)}h ago`})():"";
  function sourceSummary(candidate:Candidate){
    if(!hasFreshEvidence(candidate.sourceIds,radar.evidence,clock))return "Evidence expired or incomplete · update Radar before selecting";
    const found=candidate.sourceIds.flatMap(id=>{const source=sources.get(id);return source?[source]:[]});
    if(!found.length)return candidate.origin==="evergreen"?"Evergreen idea · shaped by your Channel DNA":candidate.origin==="outlier"?"CreatorCrew outlier · not presented as a live trend":"AI original · shaped by your Channel DNA";
    const platforms=[...new Set(found.map(item=>RESEARCH_SOURCE_LABEL[item.platform as keyof typeof RESEARCH_SOURCE_LABEL]??item.platform))];
    const ownHistory=found.every(item=>item.signalType==="account_history");
    if(ownHistory)return`Shaped by ${found.length} post${found.length===1?"":"s"} from your ${platforms.join(" + ")} history`;
    if(candidate.venueStatus==="popular_spot"){
      const supporting=Math.max(0,found.length-1);
      return supporting?`Established place + ${supporting} supporting signal${supporting===1?"":"s"} · ${platforms.join(" + ")}`:`Established place · ${platforms.join(" + ")}`;
    }
    if(candidate.venueStatus==="verified_place")return`Verified place · ${platforms.join(" + ")}`;
    return`${candidate.venueStatus==="viral_now"?"Recent buzz verified":candidate.venueStatus==="rising_local"?"Local rise detected":"Evidence-backed"} on ${platforms.join(" + ")} · ${found.length} signal${found.length===1?"":"s"}`;
  }

  function cardStake(candidate:Candidate){
    if(candidate.watchFor&&candidate.stake&&candidate.payoff)return `${candidate.stake} ${candidate.payoff}`;
    return candidate.stake&&candidate.payoff?`${candidate.stake} · ${candidate.payoff}`:candidate.dnaFit;
  }
  function cardGame(candidate:Candidate){
    const localSummary=/hinglish/i.test(radar.channel?.languages[0]??"")&&/food|taste/i.test(candidate.format)?summarizePlayableGame(candidate.game??""):undefined;
    return candidate.gameSummary??localSummary??candidate.game??candidate.angle??candidate.format;
  }

  function openComposer() {
    setFormError("");
    setIdeaDirections([]);
    requestId.current ||= crypto.randomUUID();
    composer.current?.showModal();
  }

  async function shapeOwnIdea(){
    if(ideaLabBusy||assistantMode)return;
    if(ownIdea.trim().length<15){setFormError("Place, person ya situation ke baare mein thoda aur likho.");return}
    setIdeaLabBusy(true);setFormError("");setIdeaDirections([]);
    try{const result=await withClientDeadline(shapeOwnIdeaAction({idea:ownIdea}),225_000);if(!result.ok){setFormError(result.error);return}setIdeaDirections(result.directions)}
    catch{setFormError("Challenge search interrupt ho gaya. Tumhara idea safe hai—retry karo.")}
    finally{setIdeaLabBusy(false)}
  }

  function useDirection(direction:IdeaDirection){
    setSelectedDirection(direction);
    setWorkingTitle(direction.idea.slice(0,120));setIdeaDirections([]);setFormError("");
  }

  async function select(candidate: Candidate) {
    if (!radar.run || radar.dnaChanged || selecting.current || selectedKeys.has(`${radar.run.id}:${candidate.id}`)) return;
    if(needsIdeaReview(candidate,foodChallenge)){setNotice({error:true,text:assistantMode?"This saved idea needs a fresh review in your own Pro assistant. Use Find ideas with Companion; existing projects stay unchanged.":"This saved idea needs the new shoot-worthy review. Choose Update; existing projects stay unchanged."});return;}
    if(!hasFreshEvidence(candidate.sourceIds,radar.evidence,Date.now())){setNotice({error:true,text:"The cited evidence needs refreshing. Update Radar before selecting this idea."});return;}
    selecting.current = true;
    setBusyId(candidate.id);
    setNotice(null);
    try {
      const result = await selectRadarIdeaAction({ runId: radar.run.id, candidateId: candidate.id });
      if (!result.ok) { setNotice({ error: true, text: result.error }); return; }
      setSaved(previous => previous.some(item => item.id === result.project.id) ? previous : [result.project, ...previous]);
      setNotice({ error: false, text: "Idea and its evidence are saved. Choose timing when you build the Plan." });
      router.refresh();
    } catch {
      setNotice({ error: true, text: "Connection interrupted. Retry when you're ready." });
    } finally {
      selecting.current = false;
      setBusyId(null);
    }
  }

  async function saveOwnIdea(event?: React.FormEvent<HTMLFormElement>, withCompanion=false) {
    event?.preventDefault();
    if (selecting.current) return;
    const target = deadline ? parseLocalDeadline(deadline) : undefined;
    if (deadline && !target) { setFormError("Choose a future publish target, or leave it blank for Plan."); return; }
    requestId.current ||= crypto.randomUUID();
    selecting.current = true;
    setBusyId("personal");
    setFormError("");
    try {
      const result = await createOwnIdeaProjectAction({ idea: ownIdea, title: workingTitle, deadline: target, requestId: requestId.current, direction:selectedDirection?{jobId:selectedDirection.jobId,candidateId:selectedDirection.candidateId}:undefined });
      if (!result.ok) { setFormError(result.error); return; }
      setSaved(previous => [result.project, ...previous.filter(item => item.id !== result.project.id)]);
      composer.current?.close();
      setOwnIdea(""); setWorkingTitle(""); setSelectedDirection(null); requestId.current = "";
      setNotice({ error: false, text: withCompanion?"Your idea is saved. Opening it in Companion's AI workspace.":"Your idea is in the shortlist. Open it to build your Plan." });
      if(withCompanion)router.push(`/settings/assistant?task=ideas&project=${result.projectId}`);else router.refresh();
    } catch { setFormError("Could not save. Your idea is still here—please retry."); }
    finally { selecting.current = false; setBusyId(null); }
  }

  async function refresh() {
    if (refreshing || loadingMore || assistantMode) return;
    setRefreshing(true); setNotice(null);
    try {
      const result = await withClientDeadline(refreshRadarAction({ mode: "refresh" }),225_000);
      setNotice({ text: result.ok ? `${result.count} fresh opportunities replaced the previous Radar set.` : result.error, error: !result.ok });
      if (result.ok) router.refresh();
    } catch { setNotice({ text: "Research was interrupted. Your previous ideas are safe; try again.", error: true }); }
    finally { setRefreshing(false); }
  }

  async function loadMore() {
    if (loadingMore || refreshing || !radar.run) return;
    // Existing saved cards paginate locally; don't spend an AI request to reveal them.
    if (page.nextCount) { setVisibleCount(count => count + page.nextCount); return; }
    if (radar.dnaChanged || reviewNeeded || !ready || !canResearchMore) return;
    setLoadingMore(true); setNotice(null);
    try {
      const result = await withClientDeadline(refreshRadarAction({ mode: "more", runId: radar.run.id }),225_000);
      setNotice({ text: result.ok ? `${result.count} new ideas added. You now have ${result.total}.` : result.error, error: !result.ok });
      if (result.ok) { setVisibleCount(count => count + result.count); router.refresh(); }
    } catch {
      setNotice({ text: "Fresh-angle search took too long. Your current ideas are safe; wait a moment, then refresh before retrying.", error: true });
    } finally {
      setLoadingMore(false);
    }
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault(); setDragOver(false);
    const id = event.dataTransfer.getData(dragType);
    const candidate = radar.run?.payload.candidates.find(item => item.id === id);
    if (candidate) void select(candidate);
  }

  return <main className={`ideas-studio ${radar.run?"has-radar":""}`}>
    <header className="ideas-heading">
      <div>
        <div className="ideas-breadcrumb">CREATE</div>
        <h1>Ideas</h1>
        <p>Find a direction worth making, or bring your own.</p>
      </div>
      <button className="idea-button idea-primary" onClick={openComposer}><Plus size={17} /> I have an idea</button>
    </header>

    <div className="workspace-toolbar"><Link href="/hooks">Build a hook & opening shot <Sparkles size={13}/></Link><Link href="/discover">Browse trending & outlier references <ArrowUpRight size={13}/></Link></div>
    {assistantMode&&<details className="workspace-details"><summary>Create ideas with my Pro</summary><AssistantHandoff task="ideas"/></details>}
    {!radar.channel&&<CreatorSetupPath current="radar" completed={[]} inProgress={["radar"]}/>}

    <div className="ideas-context">
      <span><Fingerprint size={17} /> <strong>{radar.channel?.name ?? "Made for your channel"}</strong></span>
      <span className="context-detail">{radar.channel ? [...radar.channel.languages, ...radar.channel.regions.slice(0, 2)].join(" · ") : "Your audience, language and style guide every idea."}</span>
      <Link href="/foundation">Your DNA <ArrowUpRight size={13} /></Link>
    </div>

    <div className="ideas-workbench">
      <section className="discovery-column" aria-label="Discover ideas">
        <div className="discovery-heading">
          <div><span className="section-kicker">DISCOVER</span><h2><Radar size={20} /> Trend Radar</h2></div>
          {assistantMode?<Link className="idea-button idea-secondary" href="/settings/assistant?task=ideas#assistant-task"><Sparkles size={14}/>Find ideas with Companion</Link>:<button className="idea-button idea-secondary" onClick={() => void refresh()} disabled={refreshing || loadingMore || !ready}>
            <RefreshCw size={14} className={refreshing ? "spin" : ""} /> {refreshing ? "Researching…" : "Update"}
          </button>}
        </div>
        <div className="radar-note">
          <span className={radar.run ? "source-dot" : "source-dot waiting"} />
          {radar.run
            ? `${radar.run.payload.candidates.length} saved ideas · ${checkedSourceCount} sources checked · ${backedIdeaCount} with source references · ${generatedAgo}. Freshness is checked before selection.`
            : !radar.signedIn ? "Sign in to activate your research team" : !radar.channel ? "Complete Channel DNA before research starts" : assistantMode ? "Assistant mode · use the task above for new ideas; saved Radar results remain readable" : !radar.brainReady ? "Connect your AI Brain to rank verified evidence" : availableSources.length ? `${availableSources.join(" + ")} connected · ready for live research` : "Connect at least one research source"}
          <Link className="radar-accounts-link" href="/accounts">Sources {availableSources.length}/{radar.health.length} <ArrowUpRight size={12}/></Link>
        </div>


        {radar.dnaChanged && <p className="action-notice" role="status">Your Channel DNA has changed. These previous ideas are preserved for reference. {assistantMode?<>Use <Link href="/settings/assistant?task=ideas#assistant-task">Find ideas with Companion</Link> to review new directions with your latest rules. No website API generation runs.</>:"Choose Update to research with your new rules before selecting or finding more."}</p>}
        {reviewNeeded&&<p className="action-notice" role="status">These are older ideas, not yet checked against the new shoot-worthy brief. {assistantMode?<>Use <Link href="/settings/assistant?task=ideas#assistant-task">Find ideas with Companion</Link> for a new reviewed direction, not the old API Update flow. Your own assistant’s included allowance applies; no paid fallback runs here.</>:"Choose Update for fewer, stronger proposals with a clear human hook, viewer takeaway and shoot checks. Updating uses your connected AI and research allowance."} Selected projects stay unchanged.</p>}
        <div className="discovery-controls">
          <label className="idea-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an angle, topic or format" aria-label="Search opportunities" /></label>
          <label className="idea-sort"><SlidersHorizontal size={14} /><select aria-label="Sort opportunities" value={sort} onChange={event => setSort(event.target.value)}><option value="fit">Best fit</option><option value="title">A–Z</option></select></label>
        </div>
        <div className="platform-filters" aria-label="Filter by platform">
          <button className={filter === "all" ? "active" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All platforms</button>
          {PLATFORMS.map(platform => <button key={platform} aria-pressed={filter === platform} className={filter === platform ? "active" : ""} onClick={() => setFilter(platform)}>{PLATFORM_LABEL[platform]}</button>)}
        </div>

        {(refreshing || loadingMore) && <div className="research-progress" role="status"><span className="spin"><LoaderCircle size={18} /></span><div><strong>{loadingMore ? "Your crew is finding fresh angles" : "Your crew is researching"}</strong><small>{loadingMore ? "Keeping your current ideas and removing repeats." : "Checking latest source material, then shaping a fresh set around your DNA."}</small></div><div className="research-line" /></div>}

        {!radar.run ? <div className="radar-welcome">
          <RadarArtwork />
          <span className="section-kicker">GOOD IDEAS START WITH YOU</span>
          <h3>{showSetup ? "Tune Radar to your world." : "Your next opportunity is out there."}</h3>
          <p>{showSetup ? "Bring your channel's DNA and your AI Brain. Your crew will turn real signals into ideas that sound like you." : "Run your first search to find fresh angles for your channel."}</p>
          {showSetup ? <Link href={setupHref} className="idea-button idea-primary">{setupLabel} <ArrowRight size={15} /></Link> : <button className="idea-button idea-primary" onClick={() => void refresh()} disabled={refreshing}>Discover ideas <ArrowRight size={15} /></button>}
          <button className="quiet-button" onClick={openComposer}>Already have something in mind? Add your idea <ArrowUpRight size={13} /></button>
        </div> : candidates.length ? <>
          <div className="opportunity-grid">
          {page.items.map((candidate, index) => {
            const alreadySelected = selectedKeys.has(`${radar.run!.id}:${candidate.id}`);
            const saving = busyId === candidate.id;
            const expired=!hasFreshEvidence(candidate.sourceIds,radar.evidence,clock);
            const needsReview=needsIdeaReview(candidate,foodChallenge);
            return <article className={`opportunity-card ${alreadySelected ? "is-saved" : ""}`} key={candidate.id}
              style={{ "--card-order": Math.min(index, 5) } as CSSProperties}
              draggable={!expired && !needsReview && !radar.dnaChanged && !alreadySelected && !busyId}
              onDragStart={event => { event.dataTransfer.setData(dragType, candidate.id); event.dataTransfer.effectAllowed = "copy"; }}
              onDragEnd={() => setDragOver(false)}>
              <div className="opportunity-top"><span className="format-tag">{candidate.origin==="trend_backed"&&(candidate.venueStatus==="popular_spot"||candidate.venueStatus==="verified_place")?"Place-backed":originLabel[candidate.origin]} · {queueLabel[candidate.queue]}</span><GripVertical size={16} className="drag-handle" aria-label="Drag idea to Selected ideas" /></div>
              <h3 title={candidate.idea}>{compactLead(candidate.idea,96)}</h3>
              {needsReview&&<p className="idea-review-note">Earlier proposal · needs fresh review</p>}
              {candidate.shootBrief?<div className="idea-opening-hook"><small>OPEN WITH</small><p>“{candidate.hook}”</p></div>:candidate.watchFor&&<p className="episode-moment">{candidate.watchFor}</p>}
              {candidate.shootBrief&&<IdeaShootBrief brief={candidate.shootBrief}/>}
              {candidate.location&&<div className={`venue-pick compact-venue ${candidate.venueStatus??"needs-verification"}`}><MapPin size={15}/><div><small>{candidate.venueStatus?venueLabel[candidate.venueStatus]:"LOCATION TO CONFIRM"}</small><strong>{candidate.location}</strong></div></div>}
              <div className="idea-card-brief"><div><small>{foodChallenge?"KISKE SAATH":"WHO’S IN IT"}</small><p>{candidate.participant??candidate.audienceNeed??candidate.whyNow}</p></div><div><small>{foodChallenge?"CHALLENGE":"WHAT HAPPENS"}</small><p>{cardGame(candidate)}</p></div><div><small>{foodChallenge?"STAKE":"WHY WATCH"}</small><p>{cardStake(candidate)}</p></div>{candidate.shootBrief?<div><small>WATCH FOR</small><p>{candidate.watchFor}</p></div>:<div><small>OPEN WITH</small><p>{compactLead(candidate.hook??candidate.idea,126)}</p></div>}</div>
              <div className="card-bottom">
                <button className="analysis-button" onClick={() => setAnalysis(candidate)}>{candidate.sourceIds.length?"View evidence":"Why this idea"} <ArrowUpRight size={13} /></button>
                <button className={`save-idea ${alreadySelected ? "saved" : ""}`} disabled={expired || needsReview || radar.dnaChanged || alreadySelected || Boolean(busyId)} onClick={() => void select(candidate)}>
                  {saving ? <LoaderCircle size={14} className="spin" /> : alreadySelected ? <Check size={14} /> : <Plus size={14} />}
                  {saving ? "Saving…" : alreadySelected ? "Selected" : needsReview?assistantMode?"Needs fresh review":"Update for fresh ideas":expired||radar.dnaChanged ? assistantMode?"Needs fresh Pro evidence":"Update Radar first" : "Use this idea"}
                </button>
              </div>
            </article>;
          })}
          </div>
          {(page.nextCount > 0 || (filter === "all" && !query.trim())) && <div className="load-more-row">
            {page.nextCount > 0 || canResearchMore && !radar.dnaChanged && !reviewNeeded && ready
              ? <button className="idea-button idea-secondary load-more-button" onClick={() => void loadMore()} disabled={loadingMore || refreshing || (!page.nextCount && (radar.dnaChanged || reviewNeeded || !ready))}>
                  {loadingMore ? <LoaderCircle size={15} className="spin" /> : <Plus size={15} />}
                  {loadingMore ? "Finding the next ideas…" : `Load ${page.nextCount || freshCapacity} more`}
                </button>
              : <span>{assistantMode?<Link href="/settings/assistant?task=ideas#assistant-task">Find ideas with Companion. Saved projects stay unchanged.</Link>:radar.dnaChanged||reviewNeeded?"Choose Update above to refresh these ideas before finding more. Your saved projects stay unchanged.":!ready?"Connect AI Brain and save your Channel DNA before requesting more ideas.":`${radar.run.payload.candidates.length} distinct ideas ready · select your strongest opportunities or Update for a fresh set.`}</span>}
          </div>}
        </> : <div className="filtered-empty"><Search size={25} /><h3>No ideas match this filter.</h3><button className="quiet-button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters <ArrowRight size={14} /></button></div>}

        <details className="coverage-details"><summary><Layers3 size={14} /><span>Research coverage</span><small>{sourceCount} source{sourceCount === 1 ? "" : "s"} returned evidence</small><ChevronDown size={14} /></summary>
          <div className="coverage-grid">{radar.health.map(item => {const report=sourceReports?.find(source=>source.platform===item.platform);const count=report?.count??evidenceCounts[item.platform]??0;return <div key={item.platform}><strong>{RESEARCH_SOURCE_LABEL[item.platform]}</strong><span>{radar.run?(count?`${count} verified signal${count===1?"":"s"} found`:(report?.status??item.status)==="available"?"Checked · no relevant result":report?.reason??item.reason):item.status === "available" ? "Ready to research" : item.reason}</span></div>})}</div>
          <p>Publishing destinations and research sources are separate. A platform appears as evidence only when it returned source material.</p>
          <Link href="/accounts">Manage connections <ArrowUpRight size={13} /></Link>
        </details>
      </section>

      <aside className={`ideas-shortlist ${dragOver ? "is-drag-over" : ""}`} aria-label="Selected ideas"
        onDragOver={event => { if (event.dataTransfer.types.includes(dragType)) { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDragOver(true); } }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver(false); }}
        onDrop={onDrop}>
        <div className="shortlist-title"><span className="shortlist-icon"><Bookmark size={18} /></span><div><h2>Selected ideas <span>{saved.length}</span></h2><p>Your next creations, in one place.</p></div></div>
        <p className="shortlist-timing-note">Select the idea first. Your team will recommend and confirm timing in Plan.</p>
        {notice && <div className={`idea-notice ${notice.error ? "has-error" : ""}`} role={notice.error ? "alert" : "status"}>{notice.error ? <CircleHelp size={16} /> : <Check size={16} />}<span>{notice.text}</span><button aria-label="Dismiss message" onClick={() => setNotice(null)}><X size={13} /></button></div>}
        <div className="shortlist-content">
          {busyId && <div className="selection-saving" role="status"><LoaderCircle size={15} className="spin" /> Saving idea and its context…</div>}
          {saved.length ? <ol className="shortlist-items">{saved.map((item, index) => <li key={item.id}><span className="queue-index">{String(index + 1).padStart(2, "0")}</span><div><Link href={`${routes[item.stage]}?project=${item.id}`} className="queue-title">{item.title}</Link><span className="queue-meta">{STAGE_LABEL[item.stage]}{item.deadline ? ` · ${displayDate(item.deadline)}` : " · timing not set"}</span><Link href={`${routes[item.stage]}?project=${item.id}`} className="queue-next">{item.stage === "idea" ? "Build the plan" : `Continue ${STAGE_LABEL[item.stage]}`} <ArrowRight size={13} /></Link></div></li>)}</ol> : <div className="shortlist-empty"><div className="empty-stack"><span /><span /><span><Plus size={20} strokeWidth={1} /></span></div><h3>Save only the ideas worth making.</h3><p>Use a Radar card to add it here.</p></div>}
        </div>
        <div className="drop-indicator"><ArrowDownToLine size={17} />{dragOver ? "Drop to save this idea" : "Drop an idea here"}</div>
        <footer className="shortlist-footer"><Sparkles size={15} /><p>Next, your crew turns each idea into<br />a hook, story and shoot plan.</p></footer>
      </aside>
    </div>

    <dialog ref={composer} className="idea-dialog" aria-labelledby="compose-heading">
      <div className="dialog-header"><span className="section-kicker">YOUR ORIGINAL IDEA</span><button aria-label="Close idea form" className="icon-button" onClick={() => composer.current?.close()}><X size={20} /></button></div>
      <h2 id="compose-heading">A rough thought is enough.</h2><p className="dialog-subtitle">Place, person ya situation batao. Tumhari crew DNA aur available evidence se useful directions banayegi—sirf wahi jo review pass karein.</p>
      <form onSubmit={event => void saveOwnIdea(event)}>
        <label>Your idea<textarea required minLength={15} maxLength={2000} autoFocus rows={5} value={ownIdea} disabled={ideaLabBusy || Boolean(busyId)} onChange={event => {setOwnIdea(event.target.value);setSelectedDirection(null);setIdeaDirections([])}} placeholder="Main Mast Punjab aaya hoon. Yahan ek person mila aur uske saath ek fresh challenge karna hai…" /></label>
        {assistantMode?<div className="action-notice"><p>Save this idea and continue with its context in Companion, or save your own rough idea below without an AI request.</p><button type="button" className="idea-button idea-secondary" disabled={!radar.signedIn||Boolean(busyId)||ownIdea.trim().length<15} onClick={()=>void saveOwnIdea(undefined,true)}><Sparkles size={14}/>Develop this idea with Companion</button></div>:<button type="button" className="idea-button idea-secondary idea-lab-trigger" disabled={ideaLabBusy||!radar.signedIn} onClick={()=>void shapeOwnIdea()}>{ideaLabBusy?<><LoaderCircle className="spin" size={15}/>Your crew is shaping and reviewing directions…</>:<><Sparkles size={15}/>Find a direction worth filming</>}</button>}
        {selectedDirection&&<p className="action-notice" role="status">Selected: {selectedDirection.idea}. Its full rules and evidence will go to Plan. <button type="button" onClick={()=>setSelectedDirection(null)}>Clear direction</button></p>}
        {ideaDirections.length>0&&<section className="idea-directions" aria-label="Challenge directions"><small>CHOOSE ONE DIRECTION</small>{ideaDirections.map((direction,index)=><article key={`${direction.idea}-${index}`}><span>{String(index+1).padStart(2,"0")}</span><div><strong>{direction.idea}</strong><p><b>Challenge</b>{direction.game}</p><p><b>Stake</b>{direction.stake} · {direction.payoff}</p><small>“{direction.hook}”</small>{direction.shootBrief&&<IdeaShootBrief brief={direction.shootBrief}/>}</div><button type="button" onClick={()=>useDirection(direction)}>Use this</button></article>)}</section>}
        <label>Working name <small>Optional · you can refine the title in Plan</small><input value={workingTitle} maxLength={120} onChange={event => setWorkingTitle(event.target.value)} placeholder="A short name you'll recognise" /></label>
        <label>Publish target <small>Optional · your team will suggest timing in Plan</small><input type="datetime-local" value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
        {formError && <p className="form-message" role="alert">{formError}</p>}
        {!radar.signedIn && <p className="compose-login"><Link href="/login">Sign in</Link> to save your idea. You can write it here first.</p>}
        <div className="dialog-footer"><button type="button" className="idea-button idea-secondary" onClick={() => composer.current?.close()}>Keep thinking</button><button className="idea-button idea-primary" disabled={ideaLabBusy || Boolean(busyId) || !radar.signedIn}>{busyId === "personal" ? <LoaderCircle className="spin" size={15} /> : <Plus size={15} />}Save to selected ideas</button></div>
      </form>
    </dialog>

    <dialog ref={detail} className="idea-dialog analysis-dialog" aria-labelledby="analysis-heading" onClose={() => setAnalysis(null)}>
      <div className="dialog-header"><span className="section-kicker">BEHIND THE IDEA</span><button className="icon-button" aria-label="Close idea analysis" onClick={() => detail.current?.close()}><X size={20} /></button></div>
      {analysis && <><h2 id="analysis-heading">{analysis.idea}</h2>{analysis.location&&<div className="analysis-section"><h3>Where to shoot</h3><p>{analysis.location}</p>{analysis.venueStatus&&<small>{venueLabel[analysis.venueStatus]} · {analysis.venueReason}</small>}</div>}{analysis.watchFor&&<div className="analysis-section"><h3>The moment worth watching</h3><p>{analysis.watchFor}</p></div>}{analysis.venueFit&&<div className="analysis-section"><h3>Why here · confirm before shooting</h3><p>{analysis.venueFit}</p></div>}{analysis.participant&&<div className="analysis-section"><h3>Kiske saath</h3><p>{analysis.participant}</p></div>}{analysis.game&&<div className="analysis-section"><h3>Exact challenge</h3><p>{analysis.game}</p></div>}{analysis.stake&&<div className="analysis-section"><h3>Stake & payoff</h3><p>{analysis.stake} · {analysis.payoff}</p></div>}<div className="analysis-section"><h3>What people want</h3><p>{analysis.audienceNeed??analysis.whyNow}</p></div><div className="analysis-section"><h3>The opportunity gap</h3><p>{analysis.opportunityGap??"A useful answer can be made more specific and more native to your channel."}</p></div><div className="analysis-section"><h3>Your angle</h3><p>{analysis.angle??analysis.format}</p></div><div className="analysis-section"><h3>Opening hook</h3><p>{analysis.hook??analysis.idea}</p></div><div className="analysis-section"><h3>Why now</h3><p>{analysis.whyNow}</p></div><div className="analysis-section"><h3>Why it fits your channel</h3><p>{analysis.dnaFit}</p><small>Opportunity score · {analysis.score}/100 · {analysis.confidence} evidence confidence</small></div><div className="analysis-section"><h3>Source material</h3><p>{sourceSummary(analysis)}</p>{analysis.sourceIds.length ? analysis.sourceIds.map(id => { const source = sources.get(id); if (!source || !validEvidenceUrl(source.url,source.platform)) return <p key={id}>Source no longer available. Refresh Radar before using this idea.</p>; return <a className="analysis-source" href={source.url} key={id} target="_blank" rel="noreferrer"><span><strong>{source.title}</strong><small>{RESEARCH_SOURCE_LABEL[source.platform as keyof typeof RESEARCH_SOURCE_LABEL]??source.platform} · captured {displayDate(source.capturedAt)}</small></span><ArrowUpRight size={16} /></a>; }) : <p>This is an original CreatorCrew concept shaped from your Channel DNA. It is not presented as a live trend.</p>}</div><p className="analysis-footnote">Evidence supports the opportunity—not a performance guarantee. Your crew carries this full brief into Plan when you select it.</p></>}
    </dialog>
  </main>;
}
