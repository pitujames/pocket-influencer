import Link from "next/link";
import { ArrowRight, Laptop, ShieldCheck } from "lucide-react";
import type { AssistantTask } from "@/assistant/experience";
import "./assistant-handoff.css";

export function AssistantHandoff({ task, projectId, compact = false }: { task: AssistantTask; projectId?: string; compact?: boolean }) {
  const titles = { ideas: "Find a direction using your Channel DNA.", plan: "Compare answers before your team builds the plan.", engage: "Review reply suggestions before using them.", learn: "Compare observations from your saved results." };
  const actions = { ideas: "Ideas with Companion", plan: "Plan with Companion", engage: "Reply drafts with Companion", learn: "Learn with Companion" };
  const query = new URLSearchParams({ task });
  if (projectId) query.set("project", projectId);
  return <section className={`assistant-handoff ${compact ? "compact" : ""}`} aria-label="AI Companion next step"><div className="assistant-handoff-icon"><Laptop size={20} /></div><div><span>PREPARE · CREATE · REVIEW · CHOOSE</span><h2>{titles[task]}</h2><p>Continue with this project in the AI workspace. Connect its brief to Companion, run it yourself in Gemini, review the returned answer and choose your private team input. Optional API comparison is available after the answer returns.</p><small><ShieldCheck size={12} />Connecting and checklist comparison run no model. API generation is separate and explicitly approved. Nothing is posted or sent.</small></div><Link className="btn" href={`/settings/assistant?${query.toString()}`}>{actions[task]}<ArrowRight size={14} /></Link></section>;
}
