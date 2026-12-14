"use client";

import { useRef, useState } from "react";
import { ArrowRight, CheckCircle2, ExternalLink, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { connectBrainAction, testBrainAction, useSavedBrainAction } from "@/app/actions/brain";
import { AI_PROVIDERS } from "@/ai/providers";
import { PUBLIC_AI_PROVIDERS, initialBrainSelection } from "@/ai/public-providers";

const PROVIDERS = {
  google: { label: "Gemini", maker: "Google AI Studio", note: "Your saved model stays active until you change it · provider limits apply", url: "https://aistudio.google.com/apikey", placeholder: "Paste your Gemini API key" },
  openai: { label: "OpenAI", maker: "GPT models", note: "Paid API access, separate from ChatGPT · choose your model below", url: "https://platform.openai.com/api-keys", placeholder: "Paste your OpenAI API key" },
  anthropic: { label: "Claude", maker: "Anthropic", note: "Strong writing and reasoning", url: "https://console.anthropic.com/settings/keys", placeholder: "Paste your Anthropic API key" },
  openrouter: { label: "OpenRouter", maker: "Many model families", note: "One key, many model choices", url: "https://openrouter.ai/settings/keys", placeholder: "Paste your OpenRouter API key" },
  groq: { label: "Groq", maker: "Fast open models", note: "Fast and budget-friendly", url: "https://console.groq.com/keys", placeholder: "Paste your Groq API key" },
  mistral: { label: "Mistral", maker: "Mistral AI", note: "Efficient multilingual models", url: "https://console.mistral.ai/api-keys", placeholder: "Paste your Mistral API key" },
  deepseek: { label: "DeepSeek", maker: "DeepSeek Platform", note: "Reasoning-focused option", url: "https://platform.deepseek.com/api_keys", placeholder: "Paste your DeepSeek API key" },
  xai: { label: "Grok", maker: "xAI", note: "xAI model family", url: "https://console.x.ai/", placeholder: "Paste your xAI API key" },
} as const;

type Provider = keyof typeof PROVIDERS;
type Saved = { provider: string; model: string; keyHint: string; status: string; primary: boolean; verifiedAt: Date | null };

export function BrainSettings({ connections, signedIn = false }: { connections: Saved[]; signedIn?: boolean }) {
  const initial = initialBrainSelection(connections);
  const [provider, setProvider] = useState<Provider>(initial.provider);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState<string>(initial.model);
  const [testing, setTesting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const keyInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const selected = PROVIDERS[provider];
  const primary = connections.find(connection => connection.primary && connection.status === "connected");
  const savedSelected = connections.find(connection => connection.provider === provider && connection.status === "connected");

  function chooseProvider(next: Provider) {
    if(busy || testing)return;
    setProvider(next);
    setModel(connections.find(item=>item.provider===next)?.model ?? AI_PROVIDERS[next].defaultModel);
    setApiKey("");
    setMessage("");
    setHasError(false);
    requestAnimationFrame(() => keyInput.current?.focus());
  }

  async function connect() {
    if(busy || testing)return;
    const cleanKey = apiKey.trim();
    if (cleanKey.length < 12) {
      setHasError(true);
      setMessage(`${selected.label} ki API key pehle paste karo.`);
      keyInput.current?.focus();
      return;
    }
    setBusy(true); setMessage(""); setHasError(false);
    try {
      const result = await connectBrainAction({ provider, apiKey: cleanKey, model });
      if (!result.ok) { setHasError(true); setMessage(result.error); return; }
      setMessage(`${result.label} key and model saved. Run a generation test to check quota and response availability.`);
      setApiKey("");
      router.refresh();
    } catch {
      setHasError(true);
      setMessage("Connection interrupted. Refresh to check whether the key was saved before retrying.");
    } finally { setBusy(false); }
  }

  async function testConnection(){
    if(testing || busy)return;
    setTesting(true);setMessage("");setHasError(false);
    try{const result=await testBrainAction();setHasError(!result.ok);setMessage(result.ok?result.message:result.error);}
    catch{setHasError(true);setMessage("The connection test was interrupted. Your saved settings are unchanged.");}
    finally{setTesting(false);}
  }

  async function activateSaved(next: Provider, nextModel?: string) {
    if(busy || testing)return;
    setBusy(true);setMessage("");setHasError(false);
    try {
      const result=await useSavedBrainAction({provider:next,model:nextModel});
      setHasError(!result.ok);
      setMessage(result.ok?`${PROVIDERS[next].label} is now active. New ideas and plans will use this saved connection. Generation has not been tested yet.`:result.error);
      if(result.ok){setProvider(next);setModel(nextModel??connections.find(item=>item.provider===next)?.model??AI_PROVIDERS[next].defaultModel);router.refresh();}
    }catch{setHasError(true);setMessage("Selection interrupted. Refresh to check the active provider.");}
    finally{setBusy(false);}
  }

  return <div className="brain-workspace">
    {primary && <section className="brain-ready">
      <span><CheckCircle2 size={18}/><span><strong>Active AI for new requests</strong><small>{PROVIDERS[primary.provider as Provider]?.label ?? primary.provider} · {primary.model}</small></span></span>
      <div className="brain-ready-actions"><button className="btn" disabled={testing||busy} onClick={()=>void testConnection()}>{testing?<><LoaderCircle className="spin" size={15}/>Testing…</>:"Test generation"}</button><button className="btn primary" onClick={() => router.push("/ideas")}>Open Trend Radar <ArrowRight size={15}/></button></div>
    </section>}

    {message && <div className={`brain-message ${hasError ? "error" : ""}`} role={hasError ? "alert" : "status"}><ShieldCheck size={14}/>{message}</div>}
    {!signedIn && <p className="action-notice"><a href="/login">Sign in first</a> to securely save your key. Do not paste it until you are signed in.</p>}
    <section className="surface provider-picker">
      <div className="provider-picker-head"><div><span className="eyebrow">Bring your own key</span><h2>Choose your AI</h2><p className="muted">Your provider powers ideas, plans and creative guidance. Its pricing and limits apply; we never silently switch to another paid provider.</p></div></div>
      <div className="provider-directory">
        {PUBLIC_AI_PROVIDERS.map(id => [id, PROVIDERS[id]] as const).map(([id, info]) => <article className={`provider-card ${provider === id ? "selected" : ""}`} key={id}>
          <button type="button" className="provider-select" disabled={busy||testing} onClick={() => chooseProvider(id)} aria-pressed={provider === id}>
            <span><strong>{info.label}</strong></span>
            <small>{info.maker}</small><p>{info.note}</p>
          </button>
          <a href={info.url} target="_blank" rel="noreferrer">Get API key <ExternalLink size={12}/></a>
        </article>)}
      </div>
    </section>

    <section className="surface brain-connect-simple">
      <div className="brain-connect-title"><span className="provider-number">2</span><div><span className="eyebrow">Connect selected provider</span><h2>Paste your {selected.label} key</h2></div></div>
      <p className="muted">Key nahi hai? <a href={selected.url} target="_blank" rel="noreferrer">Get it from {selected.maker} <ExternalLink size={11}/></a>. Naye tab se key copy karke yahan paste karo.</p>
      <div className="brain-key-note"><strong>Sign-in and AI access are separate</strong><span>Saving checks key and model visibility. “Test generation” makes a small request using your provider quota; it does not certify creative quality.</span></div>
      {savedSelected && <div className="brain-key-note"><strong>{selected.label} key already saved</strong><span>{savedSelected.primary?"This provider is active. You can update its model without entering the key again.":`Selecting this card alone does not switch your AI. ${primary?PROVIDERS[primary.provider as Provider]?.label??primary.provider:"No provider"} is currently active.`}</span><button className="btn" disabled={!signedIn||busy||testing||!model.trim()||(savedSelected.primary&&model===savedSelected.model)} onClick={()=>void activateSaved(provider,model)}>Use saved {selected.label} connection</button></div>}
      <details className="brain-model-options"><summary>Model: {model} · advanced settings</summary><label className="brain-key-field">Model ID<input className="input" value={model} disabled={busy||testing} maxLength={120} onChange={event=>setModel(event.target.value)} placeholder="Exact model ID from your provider" required/><small className="muted">Use a model available to your API key. Free access is determined by your provider, not CreatorCrew.</small></label></details>
      <label className="brain-key-field">API key<input ref={keyInput} className={`input${hasError ? " error" : ""}`} value={apiKey} disabled={!signedIn||busy||testing} onChange={event => { setApiKey(event.target.value); setMessage(""); setHasError(false); }} onKeyDown={event => event.key === "Enter" && void connect()} type="password" autoComplete="off" placeholder={selected.placeholder}/></label>
      <button onClick={() => void connect()} className="btn primary brain-connect-button" disabled={!signedIn||busy||testing||!model.trim()}>{busy ? <><LoaderCircle className="spin" size={15}/>Verifying {selected.label}…</> : <><KeyRound size={15}/>Save {selected.label} connection</>}</button>
      <div className="brain-privacy"><ShieldCheck size={14}/><span>Your key is encrypted before storage and never shown again.</span></div>
    </section>

    {connections.length > 0 && <section className="surface connected-provider-list"><span className="eyebrow">Saved providers · only the active one runs requests</span>{connections.map(connection => <div key={connection.provider}><span><strong>{PROVIDERS[connection.provider as Provider]?.label ?? connection.provider}</strong><small>{connection.model} · {connection.keyHint}</small></span>{connection.primary?<span className="pill"><CheckCircle2 size={12}/>Active</span>:connection.status==="connected"&&Object.hasOwn(PROVIDERS,connection.provider)?<button className="btn" disabled={!signedIn||busy||testing} onClick={()=>void activateSaved(connection.provider as Provider)}>Use {PROVIDERS[connection.provider as Provider].label}</button>:<span className="pill">Needs attention</span>}</div>)}</section>}
  </div>;
}
