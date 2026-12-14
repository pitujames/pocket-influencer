import "server-only";
import type { Platform } from "@/domain/platforms";
import { providerErrorMessage } from "@/integrations/oauth-errors";

export type OAuthPlatform = Exclude<Platform,"youtube">;
export type StoredToken = {
  accessToken:string;
  refreshToken?:string;
  expiresAt?:string;
  tokenType?:string;
  metadata?:Record<string,unknown>;
};

type ProviderConfig={
  platform:OAuthPlatform;clientId?:string;clientSecret?:string;authorizeUrl:string;tokenUrl:string;scopes:string[];
  reviewNote?:string;
};

const metaVersion=process.env.META_GRAPH_VERSION??"v24.0";
function credential(name:string){const value=process.env[name]?.trim();return value||undefined}
export function providerConfig(platform:OAuthPlatform):ProviderConfig{
  switch(platform){
    case "instagram":return{platform,clientId:credential("INSTAGRAM_APP_ID"),clientSecret:credential("INSTAGRAM_APP_SECRET"),authorizeUrl:"https://www.instagram.com/oauth/authorize",tokenUrl:"https://api.instagram.com/oauth/access_token",scopes:["instagram_business_basic","instagram_business_content_publish","instagram_business_manage_comments","instagram_business_manage_insights","instagram_business_manage_messages"]};
    case "facebook":return{platform,clientId:credential("FACEBOOK_APP_ID"),clientSecret:credential("FACEBOOK_APP_SECRET"),authorizeUrl:`https://www.facebook.com/${metaVersion}/dialog/oauth`,tokenUrl:`https://graph.facebook.com/${metaVersion}/oauth/access_token`,scopes:["pages_show_list","pages_manage_engagement","pages_manage_metadata","pages_manage_posts","pages_read_engagement","pages_read_user_content","read_insights","business_management"]};
    case "threads":return{platform,clientId:credential("THREADS_APP_ID"),clientSecret:credential("THREADS_APP_SECRET"),authorizeUrl:"https://threads.net/oauth/authorize",tokenUrl:"https://graph.threads.net/oauth/access_token",scopes:["threads_basic","threads_content_publish","threads_keyword_search","threads_manage_insights","threads_manage_mentions","threads_manage_replies","threads_profile_discovery","threads_read_replies"]};
    case "pinterest":return{platform,clientId:credential("PINTEREST_APP_ID"),clientSecret:credential("PINTEREST_APP_SECRET"),authorizeUrl:"https://www.pinterest.com/oauth/",tokenUrl:"https://api.pinterest.com/v5/oauth/token",scopes:["boards:read","boards:write","pins:read","pins:write","user_accounts:read","trends_read"]};
    case "snapchat":return{platform,clientId:credential("SNAPCHAT_CLIENT_ID"),clientSecret:credential("SNAPCHAT_CLIENT_SECRET"),authorizeUrl:"https://accounts.snapchat.com/login/oauth2/authorize",tokenUrl:"https://accounts.snapchat.com/login/oauth2/access_token",scopes:["snapchat-profile-api"],reviewNote:"Snapchat Public Profile API requires Snap allowlisting before this connection can become usable."};
    case "x":return{platform,clientId:credential("X_CLIENT_ID"),clientSecret:credential("X_CLIENT_SECRET"),authorizeUrl:"https://x.com/i/oauth2/authorize",tokenUrl:"https://api.x.com/2/oauth2/token",scopes:["tweet.read","users.read","offline.access"],reviewNote:"X API access uses consumption-based credits in the X Developer Console."};
  }
}

export function appBaseUrl(){return(process.env.BETTER_AUTH_URL??(process.env.VERCEL_PROJECT_PRODUCTION_URL?`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`:"http://localhost:3000")).replace(/\/$/,"")}
export function callbackUrl(platform:OAuthPlatform){return`${appBaseUrl()}/api/connect/${platform}/callback`}
export function providerReady(platform:OAuthPlatform){const config=providerConfig(platform);return Boolean(config.clientId&&config.clientSecret)}

export function authorizationUrl(platform:OAuthPlatform,state:string,codeChallenge?:string){
  const config=providerConfig(platform);if(!config.clientId)throw new Error(`${platform} developer credentials are not configured`);
  const url=new URL(config.authorizeUrl);url.search=new URLSearchParams({client_id:config.clientId,redirect_uri:callbackUrl(platform),response_type:"code",scope:config.scopes.join(platform==="x"?" ":","),state}).toString();
  if(platform==="facebook")url.searchParams.set("auth_type","rerequest");
  if(platform==="instagram")url.searchParams.set("force_authentication","1");
  if(platform==="x"){
    if(!codeChallenge)throw new Error("X OAuth requires a PKCE code challenge");
    url.searchParams.set("code_challenge",codeChallenge);
    url.searchParams.set("code_challenge_method","S256");
  }
  return url.toString();
}

async function responseJson(response:Response){const body=await response.text();let data:Record<string,unknown>={};try{data=JSON.parse(body) as Record<string,unknown>}catch{data={raw:body}}if(!response.ok)throw new Error(providerErrorMessage(data,response.status));return data}
function tokenFrom(data:Record<string,unknown>):StoredToken{
  if(typeof data.access_token!=="string"||!data.access_token)throw new Error("Provider did not return an access token");
  const seconds=typeof data.expires_in==="number"?data.expires_in:Number(data.expires_in);
  return{accessToken:data.access_token,refreshToken:typeof data.refresh_token==="string"?data.refresh_token:undefined,tokenType:typeof data.token_type==="string"?data.token_type:undefined,expiresAt:Number.isFinite(seconds)?new Date(Date.now()+seconds*1000).toISOString():undefined,metadata:{scope:data.scope}};
}

export async function exchangeCode(platform:OAuthPlatform,code:string,codeVerifier?:string):Promise<StoredToken>{
  const config=providerConfig(platform);if(!config.clientId||!config.clientSecret)throw new Error("Developer credentials are not configured");
  if(platform==="facebook"){
    const headers={"Content-Type":"application/x-www-form-urlencoded"};
    let token=tokenFrom(await responseJson(await fetch(config.tokenUrl,{method:"POST",headers,body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,redirect_uri:callbackUrl(platform),code}),cache:"no-store",signal:AbortSignal.timeout(15000)})));
    try{token=tokenFrom(await responseJson(await fetch(config.tokenUrl,{method:"POST",headers,body:new URLSearchParams({grant_type:"fb_exchange_token",client_id:config.clientId,client_secret:config.clientSecret,fb_exchange_token:token.accessToken}),cache:"no-store",signal:AbortSignal.timeout(15000)})))}catch{}
    return token;
  }
  const headers:Record<string,string>={"Content-Type":"application/x-www-form-urlencoded"};
  const params:Record<string,string>={grant_type:"authorization_code",code,redirect_uri:callbackUrl(platform)};
  if(platform==="pinterest")headers.Authorization=`Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`;
  else if(platform==="x"){
    if(!codeVerifier)throw new Error("X OAuth verifier is missing or expired");
    headers.Authorization=`Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`;
    params.client_id=config.clientId;
    params.code_verifier=codeVerifier;
  }
  else{params.client_id=config.clientId;params.client_secret=config.clientSecret}
  const response=await fetch(config.tokenUrl,{method:"POST",headers,body:new URLSearchParams(params),cache:"no-store",signal:AbortSignal.timeout(15000)});
  let token=tokenFrom(await responseJson(response));
  if(platform==="instagram"){
    const url=new URL("https://graph.instagram.com/access_token");url.search=new URLSearchParams({grant_type:"ig_exchange_token",client_secret:config.clientSecret,access_token:token.accessToken}).toString();
    try{token=tokenFrom(await responseJson(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15000)})))}catch{}
  }
  if(platform==="threads"){
    const url=new URL("https://graph.threads.net/access_token");url.search=new URLSearchParams({grant_type:"th_exchange_token",client_secret:config.clientSecret,access_token:token.accessToken}).toString();
    try{token=tokenFrom(await responseJson(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15000)})))}catch{}
  }
  return token;
}

export async function refreshStoredToken(platform:OAuthPlatform,token:StoredToken):Promise<StoredToken|null>{
  const config=providerConfig(platform);if(!config.clientId||!config.clientSecret)return null;
  try{
    if(platform==="instagram"||platform==="threads"){
      const url=new URL(platform==="instagram"?"https://graph.instagram.com/refresh_access_token":"https://graph.threads.net/refresh_access_token");
      url.search=new URLSearchParams({grant_type:platform==="instagram"?"ig_refresh_token":"th_refresh_token",access_token:token.accessToken}).toString();
      const refreshed=tokenFrom(await responseJson(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(15000)})));
      return{...token,...refreshed,refreshToken:token.refreshToken,metadata:token.metadata};
    }
    if((platform==="pinterest"||platform==="snapchat"||platform==="x")&&token.refreshToken){
      const headers:Record<string,string>={"Content-Type":"application/x-www-form-urlencoded",Authorization:`Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`};
      const params:Record<string,string>={grant_type:"refresh_token",refresh_token:token.refreshToken};if(platform==="x")params.client_id=config.clientId;
      const data=await responseJson(await fetch(config.tokenUrl,{method:"POST",headers,body:new URLSearchParams(params),cache:"no-store",signal:AbortSignal.timeout(15000)}));
      const refreshed=tokenFrom(data);return{...token,...refreshed,refreshToken:refreshed.refreshToken??token.refreshToken,metadata:token.metadata};
    }
    return null;
  }catch{return null}
}

export async function resolveIdentity(platform:OAuthPlatform,token:StoredToken):Promise<{id:string;name:string;accessToken?:string;metadata?:Record<string,unknown>}>
{
  const bearer={Authorization:`Bearer ${token.accessToken}`};
  if(platform==="instagram"){
    const data=await responseJson(await fetch(`https://graph.instagram.com/me?fields=id,username,account_type&access_token=${encodeURIComponent(token.accessToken)}`,{cache:"no-store",signal:AbortSignal.timeout(12000)}));
    if(typeof data.id!=="string")throw new Error("Instagram account identity was not returned");return{id:data.id,name:typeof data.username==="string"?data.username:"Instagram account"};
  }
  if(platform==="facebook"){
    const data=await responseJson(await fetch(`https://graph.facebook.com/${metaVersion}/me/accounts?fields=id,name,access_token,tasks`,{headers:bearer,cache:"no-store",signal:AbortSignal.timeout(12000)}));
    const page=Array.isArray(data.data)?data.data.find(item=>item&&typeof item==="object"&&typeof(item as Record<string,unknown>).id==="string") as Record<string,unknown>|undefined:undefined;
    if(!page||typeof page.id!=="string")throw new Error("No Facebook Page was available for this account");return{id:page.id,name:typeof page.name==="string"?page.name:"Facebook Page",accessToken:typeof page.access_token==="string"?page.access_token:undefined,metadata:{tasks:page.tasks}};
  }
  if(platform==="threads"){
    const data=await responseJson(await fetch(`https://graph.threads.net/v1.0/me?fields=id,username&access_token=${encodeURIComponent(token.accessToken)}`,{cache:"no-store",signal:AbortSignal.timeout(12000)}));
    if(typeof data.id!=="string")throw new Error("Threads account identity was not returned");return{id:data.id,name:typeof data.username==="string"?data.username:"Threads account"};
  }
  if(platform==="pinterest"){
    const data=await responseJson(await fetch("https://api.pinterest.com/v5/user_account",{headers:bearer,cache:"no-store",signal:AbortSignal.timeout(12000)}));
    const id=typeof data.id==="string"?data.id:typeof data.username==="string"?data.username:null;if(!id)throw new Error("Pinterest account identity was not returned");return{id,name:typeof data.username==="string"?data.username:"Pinterest account"};
  }
  if(platform==="x"){
    const data=await responseJson(await fetch("https://api.x.com/2/users/me?user.fields=id,name,username,profile_image_url,public_metrics",{headers:bearer,cache:"no-store",signal:AbortSignal.timeout(12000)}));
    const profile=data.data&&typeof data.data==="object"?data.data as Record<string,unknown>:undefined;
    if(!profile||typeof profile.id!=="string")throw new Error("X account identity was not returned");
    return{id:profile.id,name:typeof profile.name==="string"?profile.name:typeof profile.username==="string"?`@${profile.username}`:"X account",metadata:{username:profile.username,profileImageUrl:profile.profile_image_url,publicMetrics:profile.public_metrics}};
  }
  try{
    const data=await responseJson(await fetch("https://businessapi.snapchat.com/v1/public_profiles/my_profile",{headers:bearer,cache:"no-store",signal:AbortSignal.timeout(12000)}));
    const profile=data.public_profile&&typeof data.public_profile==="object"?data.public_profile as Record<string,unknown>:undefined;
    if(profile&&typeof profile.id==="string")return{id:profile.id,name:typeof profile.display_name==="string"?profile.display_name:typeof profile.snap_user_name==="string"?profile.snap_user_name:"Snapchat Public Profile",metadata:{username:profile.snap_user_name,tier:profile.profile_tier}};
  }catch{}
  const subject=token.metadata&&typeof token.metadata.sub==="string"?token.metadata.sub:"snapchat-oauth";
  return{id:subject,name:"Snapchat Public Profile",metadata:{requiresAllowlist:true}};
}
