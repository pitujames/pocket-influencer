import"server-only";
import type{Platform}from"@/domain/platforms";import{providerJson}from"./publish-context";
/** Check the actual provider before automation, including replies made outside this app. */
export async function creatorReplyAlreadyExists(platform:Platform,commentId:string,ownId:string|undefined,ownName:string|undefined,token:string){
 let url:URL;if(platform==="youtube"){url=new URL("https://www.googleapis.com/youtube/v3/comments");url.search=new URLSearchParams({part:"snippet",parentId:commentId,maxResults:"100"}).toString();}
 else if(platform==="instagram"){url=new URL(`https://graph.instagram.com/${encodeURIComponent(commentId)}/replies`);url.search=new URLSearchParams({fields:"id,from,username",limit:"100"}).toString();}
 else if(platform==="facebook"){url=new URL(`https://graph.facebook.com/${process.env.META_GRAPH_VERSION??"v24.0"}/${encodeURIComponent(commentId)}/comments`);url.search=new URLSearchParams({fields:"id,from",limit:"100"}).toString();}
 else if(platform==="threads"){url=new URL(`https://graph.threads.net/v1.0/${encodeURIComponent(commentId)}/replies`);url.search=new URLSearchParams({fields:"id,username",limit:"100"}).toString();}else throw new Error("Reply verification unavailable.");
 if(["youtube","facebook"].includes(platform)?!ownId:!ownName)throw new Error("Creator identity unavailable.");
 const seen=new Set<string>();let unknown=false;const deadline=Date.now()+25_000;
 for(let page=0;page<5;page++){
  const remaining=deadline-Date.now();if(remaining<500)throw new Error("Reply check incomplete.");
  const data=await providerJson(await fetch(url,{headers:{Authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(Math.min(12_000,remaining))}));
  const list=platform==="youtube"?data.items:data.data;if(!Array.isArray(list))throw new Error("Reply list unavailable.");
  for(const raw of list){const row=raw as any;const id=platform==="youtube"?row?.snippet?.authorChannelId?.value:row?.from?.id;const name=row?.from?.username??row?.username;
   if(["youtube","facebook"].includes(platform)){if(!id)unknown=true;else if(id===ownId)return true;}else{if(!name)unknown=true;else if(String(name).replace(/^@/,"").toLowerCase()===ownName!.replace(/^@/,"").toLowerCase())return true;}}
  const paging=data.paging as any;const next=platform==="youtube"?data.nextPageToken:paging?.next?paging?.cursors?.after:null;
  if(!next){if(paging?.next||unknown)throw new Error("Reply identities unavailable.");return false;}
  if(typeof next!=="string"||seen.has(next)||page===4)throw new Error("Reply check incomplete.");seen.add(next);url.searchParams.set(platform==="youtube"?"pageToken":"after",next);
 }
 throw new Error("Reply check incomplete.");
}
