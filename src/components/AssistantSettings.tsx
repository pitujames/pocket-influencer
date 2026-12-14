"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowRight, Check, CheckCircle2, ChevronRight, Copy, ExternalLink, FileKey2, Laptop, LoaderCircle, LockKeyhole, RefreshCw, ShieldCheck, Sparkles, Unplug } from "lucide-react";
import { ASSISTANT_TASKS, assistantTaskPrompt, connectionState, type AssistantConnectionSummary, type AssistantProject, type AssistantTask } from "@/assistant/experience";

type Config = { version: number; baseUrl: string; token: string; expiresAt: string; channelId: string };
type Props = { channels: Array<{ id: string; name: string }>; connections: AssistantConnectionSummary[]; projects?: AssistantProject[]; enabled: boolean; mode: boolean; now?: number; initialTask?: AssistantTask; initialProjectId?: string };

function expiryLabel(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata", timeZoneName: "short" }).format(date) : "Expiry unavailable";
}

function downloadText(text: string, name: string, type = "text/plain;charset=utf-8") {
  downloadBlob(new Blob([text], { type }),name);
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AssistantSettings({ channels, connections: savedConnections, projects = [], enabled, mode, now = Date.now(), initialTask = "ideas", initialProjectId }: Props) {
  const router = useRouter();
  const connections=savedConnections.map(connection=>({...connection,label:`${connection.label} · ${connection.id.slice(0,8)}`}));
  const [channelId, setChannel] = useState(() => projects.find(item => item.id === initialProjectId)?.channelId ?? connections.find(item => connectionState(item, now) === "authorized" && channels.some(channel => channel.id === item.channelId))?.channelId ?? channels[0]?.id ?? "");
  const [label, setLabel] = useState("My personal assistant");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [task, setTask] = useState<AssistantTask>(initialTask);
  const [projectId, setProject] = useState(initialProjectId ?? "");
  const [copied, setCopied] = useState(false);
  const [kitBusy, setKitBusy] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const channel = channels.find(item => item.id === channelId);
  const authorized = connections.filter(item => item.channelId === channelId && connectionState(item, now) === "authorized");
  const hasPermission = mode && authorized.length > 0;
  const channelProjects = projects.filter(item => item.channelId === channelId);
  const eligibleProjects = channelProjects.filter(item => task !== "plan" || ["idea", "plan", "edit"].includes(item.stage));
  const selectedProject = eligibleProjects.find(item => item.id === projectId);
  const lockedProject = task === "plan" && Boolean(channelProjects.find(item => item.id === projectId && !["idea", "plan", "edit"].includes(item.stage)));
  const taskNeedsProject = task !== "ideas";
  const promptReady = Boolean(channel && (!taskNeedsProject || selectedProject));
  const prompt = promptReady ? assistantTaskPrompt(task, channel!.name, selectedProject, channel!.id) : "";
  const selectedTask = ASSISTANT_TASKS.find(item => item.id === task)!;
  useEffect(()=>{setCopied(false);setMessage(current=>current.startsWith("Task copied.")?"":current);},[task,channelId,projectId]);
  useEffect(()=>{
    const revealStep=()=>{
      if(!["#assistant-channel","#assistant-setup"].includes(window.location.hash))return;
      document.getElementById(window.location.hash.slice(1))?.querySelector("details")?.setAttribute("open","");
    };
    revealStep();window.addEventListener("hashchange",revealStep);
    return()=>window.removeEventListener("hashchange",revealStep);
  },[]);

  async function request(path: string, method: string, body: unknown) {
    if (busy) return null;
    setBusy(true); setMessage(""); setError(false);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin", signal: controller.signal });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? "The request did not complete. Refresh your connection list before retrying.");
      return result;
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error && caught.name !== "AbortError" ? caught.message : "The connection was interrupted. Refresh the saved connection list before trying again; the action may already have completed.");
      return null;
    } finally { clearTimeout(timeout); setBusy(false); router.refresh(); }
  }

  async function copyPrompt() {
    if (!promptReady) return;
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setError(false); setMessage("Task copied. Paste it into your own assistant—not into an API key field. No AI request was started here."); }
    catch { setCopied(false); promptField.current?.focus(); promptField.current?.select(); setError(true); setMessage("Your browser blocked clipboard access. Open the task preview below to copy it manually, or download the task text."); }
  }

  async function downloadStarterKit() {
    if(kitBusy || !enabled)return;
    setKitBusy(true);setError(false);setMessage("");
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),20_000);
    try {
      const response=await fetch("/api/assistant/starter-kit",{credentials:"same-origin",redirect:"error",signal:controller.signal});
      if(!response.ok || !response.headers.get("content-type")?.includes("application/zip")) {
        const result=await response.json().catch(()=>null);
        throw new Error(result?.error??"The starter download is unavailable. Your channel permission is unchanged. Please try again later.");
      }
      downloadBlob(await response.blob(),"CreatorCrew-Pro-Starter.zip");
      setMessage("Starter ZIP download requested. Extract it, read START-HERE.md, and keep your separate private connection file in its .private folder. No AI request was started.");
    } catch(caught) {setError(true);setMessage(controller.signal.aborted?"The starter download timed out. No channel permissions were changed and no AI request started. Check your connection, then retry the download.":caught instanceof Error?caught.message:"Download interrupted. No channel permissions were changed; please retry.");}
    finally{clearTimeout(timeout);setKitBusy(false);}
  }

  return <div className="assistant-settings">
    <details className="assistant-explainer workspace-details"><summary>How your Pro assistant works with CreatorCrew</summary><section className="assistant-hero" aria-labelledby="assistant-how-title">
      <div className="assistant-hero-copy"><span className="assistant-pilot"><Laptop size={13} />Personal assistant · Windows pilot</span><h2 id="assistant-how-title">Create with your Pro.<br />Keep your work here.</h2><p>Your own assistant reads your channel, creates with its included allowance, and saves private drafts back to CreatorCrew. You stay in control of the final release.</p><div className="assistant-actions"><a className="btn primary" href={hasPermission ? "#assistant-setup" : "#assistant-channel"}>{hasPermission ? "Continue setup" : "Set up my assistant"}<ArrowRight size={15} /></a><a className="assistant-text-link" href="#assistant-how">How it works <ChevronRight size={14} /></a></div></div>
      <div className="assistant-journey" id="assistant-how" aria-label="How the connection works"><div><span><FileKey2 size={19} /></span><section><strong>CreatorCrew</strong><small>Your channel & saved projects</small></section></div><i aria-hidden="true"><ArrowDownToLine size={16} /></i><div><span><Sparkles size={19} /></span><section><strong>Your Pro assistant</strong><small>Thinking happens in its own app</small></section></div><i aria-hidden="true"><ArrowDownToLine size={16} /></i><div><span><CheckCircle2 size={19} /></span><section><strong>Back to your project</strong><small>Private draft → your review → next step</small></section></div></div>
      <div className="assistant-honesty"><ShieldCheck size={16} /><p><strong>Not a website Pro-login button.</strong> In the Google pilot, you work inside the official Antigravity CLI on your computer. CreatorCrew’s website AI buttons do not run on your consumer Pro account. No Google password, API key, shared model or paid fallback is used by this connector.</p></div>
    </section></details>

    <section className="assistant-state" aria-label="Saved setup status"><div><span className={`assistant-state-dot ${hasPermission ? "ready" : ""}`} /><section><strong>{hasPermission ? "Channel permission saved" : mode ? "Assistant mode · channel permission needed" : "API mode · assistant not authorized"}</strong><small>{hasPermission ? `${channel?.name} · ${authorized.length} active connection${authorized.length === 1 ? "" : "s"}` : "No model request has been started by opening this page."}</small></section></div><button className="btn" type="button" onClick={() => { router.refresh(); setMessage("Saved connection list refreshed. This does not test Google sign-in or use AI allowance."); setError(false); }} disabled={busy}><RefreshCw size={14} />Refresh status</button><p>Website permission, Google sign-in and a successful saved plan are separate checks. This page does not verify your Google account, Pro entitlement or end-to-end acceptance.</p></section>

    {!enabled && <section className="assistant-notice" role="status"><LockKeyhole size={19} /><div><strong>This account is not in the private pilot.</strong><p>You can read the setup and prepare a task, but creating a channel connection and downloading the starter kit require pilot access. No subscription has been detected or purchased.</p><Link href="/settings/brain">Use Bring your own API instead <ArrowRight size={13} /></Link></div></section>}

    <nav className="assistant-step-nav" aria-label="Assistant setup steps"><a href="#assistant-channel"><span>{hasPermission ? <Check size={14} /> : "1"}</span>Choose channel</a><a href="#assistant-setup"><span>2</span>Open your assistant</a><a href="#assistant-task"><span>3</span>Create & review</a></nav>

    <section id="assistant-channel" className="surface assistant-step" aria-labelledby="assistant-channel-title">
      <details className="assistant-step-disclosure" open={!hasPermission || Boolean(config)} key={`channel-${channelId}-${hasPermission}-${Boolean(config)}`}><summary><span>1 · Channel permission</span><small>{hasPermission ? `${channel?.name} · saved` : "Choose & authorize your channel"}</small></summary>
      <header className="assistant-section-head"><span className="assistant-number">1</span><div><span className="eyebrow">Your workspace permission</span><h2 id="assistant-channel-title">Choose the channel you want to work on.</h2><p>One connection belongs to one channel. Your account is never assigned to other creators.</p></div></header>
      {channels.length ? <label className="assistant-field">Channel<select className="input" value={channelId} disabled={busy} onChange={event => { setChannel(event.target.value); setConsent(false); setProject(""); setCopied(false); }}>{channels.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label> : <div className="assistant-empty"><strong>First, give your assistant a channel to understand.</strong><p>Save your Channel DNA, then return here. No connection can be created without an owned channel.</p><Link className="btn primary" href="/foundation">Set up Channel DNA <ArrowRight size={14} /></Link></div>}
      {hasPermission && <div className="assistant-channel-ready"><CheckCircle2 size={21} /><div><strong>{channel?.name} is already authorized.</strong><p>Keep using your existing private connection file. You do not need a new connection just because the setup or assistant was updated.</p><a className="assistant-text-link" href="#assistant-setup">Next: open your assistant <ArrowRight size={14} /></a></div></div>}
      <details className="assistant-authorize" open={!hasPermission} key={`${channelId}-${hasPermission}`}><summary>{hasPermission ? "Need a new connection file?" : "Authorize this channel for seven days"}</summary><div className="assistant-permissions"><div><Check size={14} /><span>Read Channel DNA, projects, saved comments & metrics</span></div><div><Check size={14} /><span>Save private ideas, complete plans & reply drafts</span></div><div className="restricted"><LockKeyhole size={14} /><span>No publishing, sending messages, provider sync, billing or DNA changes</span></div></div>{hasPermission && <p className="muted">For security, old secrets cannot be downloaded again. If your original file is lost, create a replacement below and revoke the old connection after checking the replacement. Maximum three active connections.</p>}
        <label className="assistant-field">Connection name<input className="input" value={label} maxLength={60} disabled={busy || !enabled || !channelId} onChange={event => setLabel(event.target.value)} placeholder="For example: My editing laptop" /></label>
        <label className="assistant-consent"><input type="checkbox" checked={consent} disabled={busy || !enabled || !channelId} onChange={event => setConsent(event.target.checked)} /><span>I authorize this channel’s read access and private draft saves for seven days. Switch my workspace to assistant mode and deactivate my saved API keys without deleting them. This does not sign in to Google, verify or buy a Pro subscription.</span></label>
        <button className="btn primary" type="button" disabled={!enabled || !consent || !channelId || label.trim().length < 2 || busy} onClick={async () => { const result = await request("/api/assistant/connections", "POST", { channelId, label: label.trim() }); if (result) { setConfig(result.config); setConsent(false); setMessage("Channel authorized. Download your private file now, then open step 2. Your Google account has not been connected or tested by this action."); } }}>{busy ? <LoaderCircle className="spin" size={15} /> : <FileKey2 size={15} />}Authorize & create private file</button>
      </details>
      {config && <div className="assistant-download" role="status">
        <FileKey2 size={21} /><div><strong>Private file for {channels.find(item=>item.id===config.channelId)?.name??"your authorized channel"} is ready.</strong>
          {config.channelId!==channelId&&<p><strong>This file belongs to a different channel than the selector above.</strong> Keep it separate; each local connection file can access only its original authorized channel.</p>}
          <p>Download it before leaving. Put <code>connection.json</code> in the starter kit’s <code>.private</code> folder. Expires {expiryLabel(config.expiresAt)}. This file is a secret: never paste it into an AI chat or share it with an editor.</p>
          <div className="assistant-actions"><button type="button" className="btn primary" onClick={() => { downloadText(JSON.stringify(config, null, 2), "connection.json", "application/json"); setMessage("Private file download requested. Keep it in your local starter kit’s .private folder, not in Google Drive or a shared project."); }}><ArrowDownToLine size={14} />Download connection.json</button><button type="button" className="btn" onClick={() => { setConfig(null); setMessage("Private file cleared from this page. An existing downloaded copy remains valid until expiry or revocation."); }}>Clear file from page</button></div>
        </div>
      </div>}
      </details>
    </section>

    <section id="assistant-setup" className="surface assistant-step" aria-labelledby="assistant-setup-title">
      <details className="assistant-step-disclosure" open={!hasPermission}><summary><span>2 · Local assistant setup</span><small>Download, install & sign in on your computer</small></summary>
      <header className="assistant-section-head"><span className="assistant-number">2</span><div><span className="eyebrow">Once on your Windows computer</span><h2 id="assistant-setup-title">Open your own assistant—not another API.</h2><p>Use the official Antigravity CLI signed in to your own eligible Google account. Its model availability and included usage limits apply.</p></div></header>
      <div className="assistant-setup-grid">
        <div className="assistant-kit"><Laptop size={25} /><h3>Your local starter kit</h3><p>Contains the CreatorCrew connector, a setup helper and safe task instructions. It contains no Google login, API key, model or private channel file. Downloading or preparing it starts no AI request.</p>{enabled ? <button type="button" disabled={kitBusy} onClick={() => void downloadStarterKit()} className="btn primary">{kitBusy?<LoaderCircle className="spin" size={15}/>:<ArrowDownToLine size={15} />}{kitBusy?"Preparing download…":"Download starter kit (ZIP)"}</button> : <button className="btn" disabled>Starter kit · pilot access required</button>}<small>Windows pilot · Node.js 24 + official Antigravity CLI required. The standalone Gemini or Antigravity app is not sufficient for this kit.</small></div>
        <ol className="assistant-install">
          <li><strong>Download & extract the ZIP.</strong><span>Keep the kit on your computer, not in a shared folder. Open <code>START-HERE.md</code> for the exact steps and official prerequisite links.</span></li>
          <li><strong>Add your private connection file.</strong><span>Move your downloaded <code>connection.json</code> into the extracted kit’s <code>.private</code> folder. Already set up? Keep your existing private file.</span></li>
          <li><strong>Run <code>Start-CreatorCrew.cmd</code>.</strong><span>This only prepares a dedicated workspace; it does not launch Google or test your account. The helper prints the exact folder and next command.</span></li>
          <li><strong>Open the prepared workspace in Terminal, then enter <code>agy</code>.</strong><span>This starts the official interactive client. Review Google’s Terms and sign in yourself. Check the account, plan and <code>/mcp</code> connection there. Keep extra credits off; never choose paid API or Cloud billing as a fallback.</span></li>
        </ol>
      </div>
      <details className="assistant-help"><summary>Already installed, on mobile, or something didn’t open?</summary><div><p><strong>Existing local install:</strong> update the starter files while preserving your private connection file. Do not recreate permissions just to update the connector.</p><p><strong>On mobile or another computer:</strong> finish this step on the Windows computer where your assistant runs. A downloaded ZIP cannot launch a desktop app from this website.</p><p><strong>Missing prerequisite:</strong> follow <code>START-HERE.md</code> for the official Node and Antigravity CLI install pages. The kit does not install a paid model or bypass Google’s login.</p><p><strong>Wrong account / limit reached:</strong> check the account in the official assistant and wait for its allowance to reset. CreatorCrew will not rotate accounts, buy credits or fall back to a paid API.</p><p><strong>Expired, revoked or missing file:</strong> use step 1 to authorize a replacement explicitly. Don’t paste a bearer token into chat.</p><a href="https://antigravity.google/docs/install/" target="_blank" rel="noreferrer">Official Antigravity setup <ExternalLink size={12} /></a></div></details>
      </details>
    </section>

    <section id="assistant-task" className="surface assistant-step" aria-labelledby="assistant-task-title"><header className="assistant-section-head"><span className="assistant-number">3</span><div><span className="eyebrow">Your next useful action</span><h2 id="assistant-task-title">Pick a task. Create there. Review here.</h2><p>Copy a ready-to-use task into your own assistant. Copying or downloading it does not use AI allowance.</p></div></header><div className="assistant-task-grid" role="group" aria-label="Choose an assistant task">{ASSISTANT_TASKS.map(item => <button type="button" className={`assistant-task-choice ${task === item.id ? "selected" : ""}`} aria-pressed={task === item.id} key={item.id} onClick={() => { setTask(item.id); setCopied(false); }}><strong>{item.title}</strong><small>{item.detail}</small>{task === item.id && <CheckCircle2 size={15} />}</button>)}</div>
      {taskNeedsProject && <label className="assistant-field">Project<select className="input" value={selectedProject?.id??""} onChange={event => { setProject(event.target.value); setCopied(false); }}><option value="">Choose a project from {channel?.name ?? "your selected channel"}</option>{eligibleProjects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
      {lockedProject&&<p className="assistant-inline-note">This project has reached publication or a later stage. Keep its release unchanged. Choose an earlier-stage project above, or start with a new idea; this page will not prepare a plan-replacement task for it.</p>}
      {taskNeedsProject && !channelProjects.length && <p className="assistant-inline-note">This channel has no saved projects yet. Start with “Find my next idea”, or <Link href="/projects">open Project Library</Link>.</p>}
      <div className="assistant-task-outcome"><Sparkles size={16} /><p>{selectedTask.outcome}{task === "plan" && " The plan is not approved or published by saving it."}{task === "engage" && " Your assistant reads saved comments; it does not run a fresh sync."}{task === "learn" && " Your assistant reads saved snapshots, not live analytics."}</p></div>
      {!hasPermission && <p className="assistant-inline-note">You can prepare this task now. Finish channel authorization and local setup before asking the assistant to use CreatorCrew.</p>}
      <div className="assistant-actions"><button className="btn primary" type="button" disabled={!promptReady} onClick={() => void copyPrompt()}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Task copied" : "Copy task for my assistant"}</button><button className="btn" type="button" disabled={!promptReady} onClick={() => { downloadText(prompt, `CreatorCrew-${task}-task.txt`); setMessage("Task text download requested. It includes no connection secret and starts no AI request."); setError(false); }}><ArrowDownToLine size={15} />Download task text</button><Link href={selectedProject && task === "plan" ? `/plan?project=${selectedProject.id}` : "/projects"} className="assistant-text-link">{selectedProject && task === "plan" ? "Review project plan" : "Open Project Library"}<ArrowRight size={14} /></Link></div>
      <details className="assistant-prompt-preview"><summary>Preview or manually copy the exact task</summary><label className="assistant-field"><span>Task text · no secrets</span><textarea ref={promptField} readOnly className="input" value={prompt || "Choose a channel and, for this task, a saved project first."} rows={9} aria-label="Assistant task text" /></label></details><div className="assistant-review-note"><ShieldCheck size={16} /><p><strong>Before calling setup complete:</strong> check that your assistant can read the correct channel, save a complete unapproved plan, and reopen it in CreatorCrew. A connection badge, Google Pro badge or successful copy is not that verification.</p></div>
    </section>

    <section className="surface assistant-connections" aria-labelledby="assistant-connections-title"><header><div><span className="eyebrow">You control access</span><h2 id="assistant-connections-title">Your channel connections</h2></div><span className="assistant-count">{connections.filter(item => connectionState(item, now) === "authorized").length} active</span></header>{connections.length ? connections.map(connection => { const state = connectionState(connection, now); return <div className="assistant-connection" key={connection.id}><div><strong>{connection.label}</strong><small>{channels.find(item => item.id === connection.channelId)?.name ?? "Channel no longer available"}</small><span className={`assistant-connection-status ${state}`}>{state === "authorized" ? `Permission expires ${expiryLabel(connection.expiresAt)}` : state === "expired" ? "Expired · create a new connection to resume" : "Revoked · this connection can no longer access your channel"}</span></div>{confirmRevoke === connection.id ? <div className="assistant-revoke-confirm"><p>Disconnect this assistant now? Saved projects stay in CreatorCrew.</p><button className="btn" type="button" disabled={busy} onClick={async () => { const result = await request("/api/assistant/connections", "DELETE", { id: connection.id }); if (result) { setConfirmRevoke(null); setMessage("Connection revoked. Saved drafts remain; API generation stays blocked until you explicitly return to API mode and activate a key."); } }}>Yes, revoke access</button><button className="assistant-text-link" type="button" disabled={busy} onClick={() => setConfirmRevoke(null)}>Keep connected</button></div> : <button className="btn" type="button" disabled={busy || state !== "authorized"} onClick={() => setConfirmRevoke(connection.id)}><Unplug size={13} />{state === "authorized" ? "Revoke" : state === "expired" ? "Expired" : "Revoked"}</button>}</div>; }) : <div className="assistant-empty"><FileKey2 size={21} /><strong>No channel permissions yet.</strong><p>Authorize one channel in step 1. Owning a Pro subscription alone does not create a CreatorCrew connection.</p></div>}
      {mode && <details className="assistant-help"><summary>Prefer the website’s API-powered AI buttons?</summary><div><p>Return to Bring your own API. This revokes all your assistant connections. Your encrypted API keys stay saved but inactive; you must explicitly select a key in AI Brain. No AI call runs when switching modes.</p><button className="btn" type="button" disabled={busy} onClick={async () => { const result = await request("/api/assistant/mode", "POST", { mode: "api" }); if (result) { setConfig(null); setMessage(result.message); } }}>Revoke assistant connections & return to API mode</button></div></details>}
    </section>
    <div className={`assistant-feedback ${error ? "error" : ""}`} role={error ? "alert" : "status"} aria-live="polite">{message}</div>
  </div>;
}
