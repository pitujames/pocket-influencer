import Link from "next/link";
import {databaseConfigured} from "@/db/client";
import {currentUser} from "@/lib/current-user";
import {PageIntro} from "@/components/PageIntro";
import {PreviousAssistantAccess} from "@/components/PreviousAssistantAccess";
import {listAssistantConnections} from "@/assistant/state";
export default async function AssistantPage(){
  const user=await currentUser();
  if(!user||!databaseConfigured)return <main className="content"><PageIntro eyebrow="Access management" title="Previous private connections" body="Sign in to review access previously granted from your workspace."/><Link className="btn primary" href="/login">Sign in</Link></main>;
  return <main className="content"><PageIntro eyebrow="Access management" title="Previous private connections" body="These earlier permissions are separate from the browser Companion. Existing grants are preserved until expiry or your explicit revocation."/><Link className="btn" href="/settings/assistant">Open AI Companion</Link><PreviousAssistantAccess connections={await listAssistantConnections(user.id)} now={Date.now()}/></main>;
}
