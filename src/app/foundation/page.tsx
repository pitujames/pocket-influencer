import { FoundationForm } from "@/components/FoundationForm";
import { CreatorSetupPath } from "@/components/CreatorSetupPath";
import { PageIntro } from "@/components/PageIntro";
import { loadFoundation } from "@/data/foundation";
import { loadPlatformConnections } from "@/data/platforms";
import "./foundation.css";
export default async function Foundation(){const[foundation,connections]=await Promise.all([loadFoundation(),loadPlatformConnections()]);const connectedCount=connections.filter(item=>item.status==="connected").length;return <main className="content foundation-page"><CreatorSetupPath current="dna" completed={[...(foundation?["dna" as const]:[]),...(connectedCount===connections.length?["accounts" as const]:[]),...(foundation?.hasRadar?["radar" as const]:[])]} inProgress={connectedCount&&connectedCount<connections.length?["accounts"]:[]}/><PageIntro eyebrow="Foundation · Step 1" title="Teach your team who you are." body="Set your audience, primary language, creative rules and real production limits once. CreatorCrew will carry them into every idea and recommendation."/><FoundationForm initialDNA={foundation?.dna}/></main>}
