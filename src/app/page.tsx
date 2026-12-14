import {loadHome} from "@/data/home";
import {CreatorLanding} from "@/components/CreatorLanding";
import {HomeHub} from "@/components/HomeHub";
import {redirect} from "next/navigation";
import {oauthSessionFailureMessage} from "@/integrations/oauth-errors";
import "./home.css";

export default async function Home({searchParams}:{searchParams?:Promise<{error?:string|string[]; project?:string}>}={}){
 const params = await searchParams;
 if(oauthSessionFailureMessage(params?.error))redirect("/accounts?error=connection-session");
 const data = await loadHome(params?.project);
 if(!data.user)return <CreatorLanding/>;
 return <HomeHub name={data.user.name} hasChannel={Boolean(data.channel)} connections={data.connections} activeProject={data.activeProject} connectionAlerts={data.connectionAlerts}/>;
}
