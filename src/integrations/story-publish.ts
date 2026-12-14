import "server-only";
import {providerJson} from "./publish-context";

type Receipt={phase:string;containerId?:string;postId?:string};
export async function publishStory(input:{platform:"instagram"|"facebook";accountId:string;accessToken:string;imageUrl:string;onProgress:(receipt:Receipt)=>Promise<void>}){
  const {platform,accountId,accessToken,imageUrl,onProgress}=input;
  const base=platform==="instagram"?"https://graph.instagram.com":`https://graph.facebook.com/${process.env.META_GRAPH_VERSION??"v24.0"}`;
  const headers={"Content-Type":"application/x-www-form-urlencoded"};
  if(platform==="instagram"){
    const created=await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/media`,{method:"POST",headers,body:new URLSearchParams({media_type:"STORIES",image_url:imageUrl,access_token:accessToken}),signal:AbortSignal.timeout(20_000)}));
    if(typeof created.id!=="string")throw new Error("Instagram did not return a Story container.");
    await onProgress({phase:"created",containerId:created.id});
    let ready=false;
    for(let attempt=0;attempt<10;attempt++){
      const status=await providerJson(await fetch(`${base}/${encodeURIComponent(created.id)}?fields=status_code`,{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(12_000),cache:"no-store"}));
      if(status.status_code==="FINISHED"){ready=true;break;}
      if(["ERROR","EXPIRED","PUBLISHED"].includes(String(status.status_code)))throw new Error("The saved Story container needs review.");
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    if(!ready)throw new Error("Story preparation is still processing; review its saved container.");
    await onProgress({phase:"publish_requested",containerId:created.id});
    const result=await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/media_publish`,{method:"POST",headers,body:new URLSearchParams({creation_id:created.id,access_token:accessToken}),signal:AbortSignal.timeout(20_000)}));
    if(typeof result.id!=="string"||!result.id)throw new Error("Story publication was not confirmed.");
    return {id:result.id};
  }
  const photo=await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/photos`,{method:"POST",headers,body:new URLSearchParams({url:imageUrl,published:"false",access_token:accessToken}),signal:AbortSignal.timeout(20_000)}));
  if(typeof photo.id!=="string")throw new Error("Facebook did not return an unpublished photo.");
  await onProgress({phase:"publish_requested",containerId:photo.id});
  const result=await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/photo_stories`,{method:"POST",headers,body:new URLSearchParams({photo_id:photo.id,access_token:accessToken}),signal:AbortSignal.timeout(20_000)}));
  if(result.success!==true||typeof result.post_id!=="string"||!result.post_id)throw new Error("Facebook did not confirm the Story ID.");
  return {id:result.post_id};
}
