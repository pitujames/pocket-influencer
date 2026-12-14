export type CreatorProvider="meta_ai"|"gemini"|"api";
export function safeTaskReturn(value:string|undefined){
 if(!value||!value.startsWith("/")||value.startsWith("//")||value.includes("\\"))return "/settings/assistant";
 try{const url=new URL(value,"https://creatorcrew.invalid");return url.origin==="https://creatorcrew.invalid"&&["/settings/assistant","/hooks"].includes(url.pathname)?url.pathname+url.search:"/settings/assistant";}catch{return "/settings/assistant";}
}
export const assistantSetupHref=(provider:CreatorProvider,returnTo:string)=>`/settings/assistant/setup?provider=${provider}&returnTo=${encodeURIComponent(safeTaskReturn(returnTo))}`;
