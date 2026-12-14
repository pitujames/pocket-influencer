import {notFound} from "next/navigation";
import {AssistantSettings} from "@/components/AssistantSettings";
import {PageIntro} from "@/components/PageIntro";
import "../../settings/assistant/assistant.css";
export default function AssistantPreview(){
  if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)notFound();
  return <main className="content"><PageIntro eyebrow="Local visual preview · fictional data" title="Connect your own Pro" body="Preview only. All authorization controls are disabled; no real channel or subscription is connected."/><AssistantSettings channels={[{id:"00000000-0000-4000-a000-000000000001",name:"Snack Match Demo — fictional"}]} connections={[]} enabled={false} mode={false}/></main>;
}
