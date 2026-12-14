"use client";
import Link from "next/link";
import {ProWorkInProgress} from "./ProWorkInProgress";
import type {CreatorProvider} from "@/domain/assistant-setup";
export function ProviderSetupGuide({provider,returnTo,api}:{provider:CreatorProvider;returnTo:string;api:{provider:string;model:string}|null;version:string}){
 if(provider!=="api")return <main className="content provider-setup"><Link href={returnTo}>← Back to my task</Link><h1>{provider==="meta_ai"?"Meta AI":"Gemini"} connection</h1><ProWorkInProgress/></main>;
 return <main className="content provider-setup"><Link href={returnTo}>← Back to my task</Link><header><span className="eyebrow">MY API</span><h1>API settings</h1><p>This guide does not activate a key or run a request.</p></header><section className="surface"><h2>{api?"API configuration saved":"Set up your API"}</h2><p>{api?`${api.provider} · ${api.model}. Saved configuration does not verify allowance or successful generation.`:"Choose your provider and model, then add your key only in the API settings form."}</p><Link className="btn" href={`/settings/brain?returnTo=${encodeURIComponent(returnTo)}`}>Open API settings</Link><p>Provider quota or charges apply separately from a Pro subscription. Saved keys are not activated automatically.</p><Link className="btn primary" href={returnTo}>Back to my task →</Link></section></main>;
}
