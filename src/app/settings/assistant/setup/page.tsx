import Link from "next/link";
import {currentUser} from "@/lib/current-user";
import {loadBrainConnections} from "@/data/brain";
import {subscriptionMode} from "@/assistant/state";
import {safeTaskReturn} from "@/domain/assistant-setup";
import {ProviderSetupGuide} from "@/components/ProviderSetupGuide";
import {COMPANION_PACKAGE_VERSION} from "@/companion/package";
import "@/components/ai-workbench.css";
export default async function Setup({searchParams}:{searchParams:Promise<{provider?:string;returnTo?:string}>}){
 const user=await currentUser();if(!user)return <main className="content"><h1>Your assistant setup</h1><Link href="/login">Sign in</Link></main>;
 const query=await searchParams,provider=query.provider==="api"?"api":query.provider==="meta_ai"?"meta_ai":"gemini";
 const [connections,native]=await Promise.all([loadBrainConnections(),subscriptionMode(user.id)]),active=!native?connections.find(row=>row.primary&&row.status==="connected"):null;
 return <ProviderSetupGuide provider={provider} returnTo={safeTaskReturn(query.returnTo)} api={active?{provider:active.provider,model:active.model}:null} version={COMPANION_PACKAGE_VERSION}/>;
}
