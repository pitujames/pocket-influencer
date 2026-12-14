import { PlatformConnections } from "@/components/PlatformConnections";
import { CreatorSetupPath } from "@/components/CreatorSetupPath";
import { loadFoundation } from "@/data/foundation";
import { loadPlatformConnections } from "@/data/platforms";
import {currentUser} from "@/lib/current-user";
import {loadChannelLinksWorkspace} from "@/data/channel-links";
import {ChannelLinksSettings} from "@/components/ChannelLinksSettings";
import {oauthSessionFailureMessage} from "@/integrations/oauth-errors";
import "../settings/platforms/platforms.css";
import "../settings/platforms/owner-setup.css";
import "./accounts.css";

const messages:Record<string,string>={youtube:"YouTube account connected and verified.",instagram:"Instagram account connected and verified.",facebook:"Facebook Page connected and verified.",threads:"Threads account connected and verified.",pinterest:"Pinterest account connected and verified.",snapchat:"Snapchat authorization saved; partner allowlisting is still required.",x:"X account connected and verified."};
const errors:Record<string,string>={
  "instagram-meta-account-blocked":"Meta has blocked API access because the developer account needs confirmation. Complete Meta's account-confirmation check, then reconnect Instagram.",
  "instagram-credentials":"Instagram rejected the app credentials. Check that the Instagram App ID and Instagram App Secret belong to the same Meta app.",
  "instagram-redirect-uri":"Instagram rejected the callback URL. Match the exact production callback URL in Meta Developer settings.",
  "instagram-authorization-code":"Instagram authorization expired before it could finish. Reconnect and approve again.",
  "instagram-permissions":"Instagram did not grant all requested permissions. Reconnect and allow the required permissions.",
  "instagram-account-eligibility":"This Instagram account is not currently eligible for the requested business API access.",
};

export default async function Accounts({searchParams}:{searchParams:Promise<{connected?:string;error?:string;setup?:string}>}){
  const query=await searchParams;
  const [connections,foundation]=await Promise.all([loadPlatformConnections(),loadFoundation()]);
  const user=await currentUser();const profiles=user?await loadChannelLinksWorkspace(user.id):null;
  const connectedCount=connections.filter(item=>item.status==="connected").length;
  const message=query.error?oauthSessionFailureMessage(query.error)??errors[query.error]??"Connection failed. Start a fresh connection below; no new connection was verified.":query.connected?messages[query.connected]??"Account connected.":query.setup?`${query.setup} needs app-owner developer credentials before creators can connect.`:undefined;
  return <main className="connections-page">{connectedCount===0&&<CreatorSetupPath current="accounts" completed={foundation?["dna"]:[]}/>}<PlatformConnections connections={connections} message={message}/>{profiles&&<ChannelLinksSettings channel={profiles.channel} saved={profiles.saved}/>}</main>;
}
