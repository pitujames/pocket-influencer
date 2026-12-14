import "server-only";
import type { PlatformPackage } from "@/domain/contracts";
import { providerJson } from "./publish-context";
import {publishCaption} from "./publish-caption";
import {readFacebookVisibility} from "./facebook-visibility";

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const caption = publishCaption;
export type MediaPublishProgress={containerId:string;phase:"created"|"ready"|"publish_requested"|"published";postId?:string};
type PublishOptions={onProgress?:(progress:MediaPublishProgress)=>Promise<void>};

async function pollContainer(base: string, id: string, accessToken: string, statusField: "status_code" | "status") {
  const deadline=Date.now()+180_000;
  for (let attempt = 0; attempt < 60&&Date.now()<deadline; attempt++) {
    if (attempt) await wait(3000);
    const url = new URL(`${base}/${encodeURIComponent(id)}`);
    // Instagram and Threads have different container schemas. Asking Threads for
    // Instagram's status_code rejects the entire status request before publishing.
    url.search = new URLSearchParams({ fields: `${statusField},error_message`, access_token: accessToken }).toString();
    const data = await providerJson(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) }));
    const state = String(data[statusField] ?? "").toUpperCase();
    if (state === "FINISHED") return;
    if (state === "PUBLISHED") throw new Error("This media container is already published. Check the destination before another attempt.");
    if (["ERROR", "EXPIRED"].includes(state)) throw new Error(typeof data.error_message === "string" ? data.error_message : "Provider could not process the video.");
  }
  throw new Error("The platform is still processing this video. Check its status before another attempt to avoid a duplicate.");
}

export async function publishInstagram(accountId: string, accessToken: string, mediaUrl: string, item: PlatformPackage,options:PublishOptions={}) {
  const base = "https://graph.instagram.com";
  const create = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/media`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ media_type: "REELS", video_url: mediaUrl, caption: caption(item), share_to_feed: "true", ...(item.people?.confirmed&&item.people.tags.length?{user_tags:JSON.stringify(item.people.tags.map(username=>({username})))}:{}), access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20000) }));
  if (typeof create.id !== "string") throw new Error("Instagram did not return a media container.");
  await options.onProgress?.({containerId:create.id,phase:"created"});
  await pollContainer(base, create.id, accessToken, "status_code");
  await options.onProgress?.({containerId:create.id,phase:"ready"});
  await options.onProgress?.({containerId:create.id,phase:"publish_requested"});
  const published = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/media_publish`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: create.id, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20000) }));
  if (typeof published.id !== "string") throw new Error("Instagram did not confirm the Reel.");
  await options.onProgress?.({containerId:create.id,phase:"published",postId:published.id});
  const detailsUrl = new URL(`${base}/${encodeURIComponent(published.id)}`);detailsUrl.search = new URLSearchParams({ fields: "permalink", access_token: accessToken }).toString();
  const details: Record<string, unknown> = await providerJson(await fetch(detailsUrl, { cache: "no-store", signal: AbortSignal.timeout(12000) })).catch(() => ({}));
  return { id: published.id, url: typeof details.permalink === "string" ? details.permalink : undefined };
}

export async function publishThreads(accountId: string, accessToken: string, mediaUrl: string, item: PlatformPackage,options:PublishOptions={}) {
  const base = "https://graph.threads.net/v1.0";
  const create = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/threads`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ media_type: "VIDEO", video_url: mediaUrl, text: caption(item), access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20000) }));
  if (typeof create.id !== "string") throw new Error("Threads did not return a media container.");
  await options.onProgress?.({containerId:create.id,phase:"created"});
  await pollContainer(base, create.id, accessToken, "status");
  await options.onProgress?.({containerId:create.id,phase:"ready"});
  await options.onProgress?.({containerId:create.id,phase:"publish_requested"});
  const published = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/threads_publish`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: create.id, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20000) }));
  if (typeof published.id !== "string") throw new Error("Threads did not confirm the post.");
  await options.onProgress?.({containerId:create.id,phase:"published",postId:published.id});
  const detailsUrl = new URL(`${base}/${encodeURIComponent(published.id)}`);detailsUrl.search = new URLSearchParams({ fields: "permalink", access_token: accessToken }).toString();
  const details: Record<string, unknown> = await providerJson(await fetch(detailsUrl, { cache: "no-store", signal: AbortSignal.timeout(12000) })).catch(() => ({}));
  return { id: published.id, url: typeof details.permalink === "string" ? details.permalink : undefined };
}

export async function publishFacebook(accountId: string, accessToken: string, mediaUrl: string, item: PlatformPackage,options:PublishOptions={}) {
  const version = process.env.META_GRAPH_VERSION ?? "v24.0";
  const data = await providerJson(await fetch(`https://graph.facebook.com/${version}/${encodeURIComponent(accountId)}/videos`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ file_url: mediaUrl, title: item.title, description: caption(item), published: "true", access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(60000) }));
  if (typeof data.id !== "string") throw new Error("Facebook did not confirm the video upload.");
  await options.onProgress?.({containerId:data.id,phase:"publish_requested",postId:data.id});
  const deadline=Date.now()+120_000;
  while(Date.now()<deadline){
    const state=await readFacebookVisibility(data.id,accessToken);
    if(state.published){await options.onProgress?.({containerId:data.id,phase:"published",postId:data.id});return { id: data.id, url: `https://www.facebook.com/${encodeURIComponent(data.id)}` };}
    if(state.failed)throw new Error("Facebook could not process the uploaded video. Check the original upload before retrying.");
    if(!state.known)throw new Error("Facebook accepted the upload, but public processing status is unavailable. Check the original upload before retrying.");
    await wait(5000);
  }
  throw new Error("Facebook accepted the upload but has not confirmed a public, processed video. Check the saved upload; do not upload it twice.");
}
