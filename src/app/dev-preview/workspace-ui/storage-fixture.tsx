import {MediaStorageSettings} from "@/components/MediaStorageSettings";
import {PageIntro} from "@/components/PageIntro";
import type {loadMediaStorage} from "@/data/media-storage";
// Parent page is development-only and 404 in every Vercel deployment.
export default function StoragePreview(){
 const project="00000000-0000-4000-8000-000000000001",channel="00000000-0000-4000-8000-000000000002";
 const data:NonNullable<Awaited<ReturnType<typeof loadMediaStorage>>>={
  connection:{channel:{id:channel,name:"Fictional Demo Channel"},enabled:true,configured:true,connected:true,needsAttention:false,email:"demo@example.test",quota:{usage:String(2.5*1024**3),limit:String(15*1024**3)},checkedAt:"2026-10-29T04:00:00Z"},
  channels:[{id:channel,name:"Fictional Demo Channel"}],projects:[{id:project,title:"Day 13: A subscriber’s favourite food spot"}],project:{id:project,title:"Day 13: A subscriber’s favourite food spot"},
  files:[{id:project,name:"day-13-final.mp4",provider:"drive",origin:"blob",masterUrl:null,size:110*1024**2,archiveState:"completed",websiteCopy:"retained",retireAfterPublish:true,archiveError:null}],
  posts:[{platform:"youtube",status:"published",url:null},{platform:"instagram",status:"published",url:null},{platform:"facebook",status:"needs_review",url:null}],callbackUrl:"https://creatorcrew.example.test/api/storage/drive/callback",
 };
 return <main className="content"><PageIntro eyebrow="Your workspace" title="Video storage" body="One master. Your storage. Every posted link in its project."/><MediaStorageSettings data={data} preview/></main>;
}
