import Link from "next/link";
import {currentUser} from "@/lib/current-user";
import {databaseConfigured} from "@/db/client";
import {loadSelectedAnswerForView} from "@/data/ai-workbench";
import type {WorkbenchTask} from "@/domain/ai-workbench";
import "./ai-workbench.css";
export async function ReviewedTeamBrief({projectId,task="plan"}:{projectId?:string;task?:WorkbenchTask}){
 if(!projectId||!databaseConfigured)return null;const user=await currentUser();if(!user)return null;const chosen=await loadSelectedAnswerForView(user.id,projectId,task);const brief=chosen?.text;
 return <section className="surface aiw-team-brief"><details open={Boolean(brief)}><summary>{brief?(task==="learn"?"Your saved lesson":task==="engage"?"Your saved reply suggestions":"Your saved creative notes"):"Get help with this video"}</summary>{brief?<><p>{task==="learn"?`${chosen?.assistant} analysis · assistant-reported, not a verified analytics sync. ${chosen?.reportedAccount?`Account to review: ${chosen.reportedAccount}. `:""}Check dates and source figures before using the lesson.`:"Your chosen answer is saved with this video. Check the facts before using it; no post or reply was sent."}</p><pre>{brief}</pre></>:<p>Use this saved project and Channel DNA in Companion. Review the returned answer and choose the version for your team; API comparison is optional.</p>}<Link className="btn" href={`/settings/assistant?task=${task}&project=${projectId}`}>Get help with this video →</Link></details></section>;
}
