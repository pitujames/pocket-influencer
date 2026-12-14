"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";

export default function ErrorBoundary({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <main className="content"><section className="surface route-error" role="alert"><AlertTriangle size={24} /><span className="eyebrow">This step was interrupted</span><h1>Let's get this page back.</h1><p className="muted">Loading stopped. Try again to fetch a fresh view. This alone is not a reason to reconnect your account or change its settings.</p><p className="muted">If a save or public send was in progress, check its saved result or the original platform before repeating it. Reloading may discard unsaved form text.</p><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button className="btn primary" onClick={retry}><RefreshCw size={15} />Try again</button><button className="btn" onClick={()=>window.location.reload()}>Reload page</button><Link className="btn" href="/projects">Open Project Library</Link></div></section></main>;
}
