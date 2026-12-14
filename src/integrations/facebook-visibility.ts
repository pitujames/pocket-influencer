import "server-only";
import { providerJson } from "./publish-context";

/** Existing Video API read fields, also used by the cloud scheduler. No write. */
export async function readFacebookVisibility(videoId: string, accessToken: string) {
  const version=process.env.META_GRAPH_VERSION??"v24.0";
  const url=new URL(`https://graph.facebook.com/${version}/${encodeURIComponent(videoId)}`);
  url.search=new URLSearchParams({fields:"status,published",access_token:accessToken}).toString();
  const data=await providerJson(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15_000)}));
  const status=(data.status as {video_status?:string}|undefined)?.video_status;
  return {known:typeof data.published==="boolean"&&typeof status==="string",published:data.published===true&&status==="ready",failed:status==="error"};
}
