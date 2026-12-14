// Anonymous, non-delivering checks only. Never use a signed-in cookie here.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const execute=promisify(execFile);
const args=process.argv.slice(2).filter(value=>value!=="--idea-only");
const ideaOnly=process.argv.includes("--idea-only");
const base=new URL(args[0]??"https://creatorcrew-studio.vercel.app");
// Optional installed CLI entry point: uses existing Vercel access, not app login.
const vercelCli=args[1];
if(!["https:","http:"].includes(base.protocol))throw new Error("Expected an HTTP(S) deployment URL.");
const project="cc8b947c-ab79-4db3-957f-96f1d3ea13bb";
const checks=[
 {path:"/?error=state_mismatch",status:[200,307],redirectTo:"/accounts?error=connection-session"},
 ...["/","/login","/privacy","/foundation","/accounts","/settings/brain",...(!ideaOnly?["/settings/readiness","/settings/operations","/settings/automation","/settings/assistant","/settings/assistant/advanced","/settings/assistant/setup","/settings/assistant/companion","/handoff","/editor/handoff","/discover","/analytics"]:[]),"/settings/platforms","/ideas","/hooks","/plan","/edit","/publish","/engage","/comments","/learn","/projects"].map(path=>({path,status:[200]})),
 ...(ideaOnly?[{path:"/settings/readiness",status:[404]}]:[]),
 {path:"/dev-preview/release?stage=story",status:[404]},
 {path:"/dev-preview/ideas",status:[404]},
 ...(!ideaOnly?[
  {path:"/dev-preview/assistant",status:[404]},
  {path:"/dev-preview/discover",status:[404]},
  {path:"/dev-preview/analytics",status:[404]},
  {path:"/dev-preview/scheduler",status:[404]},
  {path:"/dev-preview/workspace-ui",status:[404]},
  {path:"/api/assistant/tools",method:"POST",status:[401]},
  {path:"/api/assistant/connections",method:"POST",status:[403]},
  {path:"/api/assistant/mode",method:"POST",status:[403]},
  {path:"/api/assistant/starter-kit",status:[401]},
  {path:"/api/companion/download",status:[401]},
  {path:"/dev-preview/companion-panel/panel.html",status:[404]},
  {path:"/settings/storage",status:[200]},
  {path:"/api/storage/drive/status",status:[401]},
  ...["start","uploads","archive"].map(action=>({path:`/api/storage/drive/${action}`,method:"POST",status:[403]})),
  {path:"/api/storage/media",status:[403]},
 ]:[]),
 {path:"/api/auth/get-session",status:[200],json:true},
 {path:"/api/automation/health",status:[401]},
 {path:"/api/automation/tick",status:[401]},
 {path:"/api/automation/comments/tick",status:[401]},
 {path:"/api/automation/schedules/tick",status:[401]},
 {path:"/settings/scheduler",status:[200]},
 ...["connections","ideas","planning","publishing","growth"].map(section=>({path:`/workspace/${section}`,status:[200]})),
 {path:"/workspace/not-a-section",status:[404]},
 {path:`/api/final-video?project=${project}`,status:[401]},
 ...(!ideaOnly?[{path:`/api/final-video?project=${project}&platform=youtube`,status:[401]}]:[]),
 {path:`/api/story-asset?project=${project}&job=${project}`,status:[401]},
 {path:"/api/webhooks/instagram",status:[403]},
 // No cookies and no valid request: these must reject before any provider call.
 ...["youtube","instagram","facebook","threads","pinterest"].map(platform=>({path:`/api/publish/${platform}`,method:"POST",status:[401]})),
 {path:"/api/webhooks/instagram",method:"POST",status:[503]},
];
const results=[];
async function readResponse(check){
 if(vercelCli){
  const args=[vercelCli,"curl",check.path,"--deployment",base.origin,"--scope","team_QKppX7dumCalhCcjpAKi8bsD","--","--silent","--show-error","--max-time","30","--write-out","\\nCREATOR_STATUS:%{http_code}\\nCREATOR_REDIRECT:%{redirect_url}"];
  if(check.method)args.push("--request",check.method,"--header","Content-Type: application/json","--data","{}");
  const {stdout}=await execute(process.execPath,args,{timeout:45_000,maxBuffer:3*1024*1024});
  const marker=stdout.lastIndexOf("\nCREATOR_STATUS:");if(marker<0)throw new Error("Missing response status");
  const metadata=stdout.slice(marker+16).trim().split("\n");
  return{status:Number(metadata[0]),body:stdout.slice(0,marker),location:metadata[1]?.replace(/^CREATOR_REDIRECT:/,"").trim()};
 }
 const response=await fetch(new URL(check.path,base),{method:check.method??"GET",redirect:"manual",headers:check.method?{"Content-Type":"application/json"}:{},body:check.method?"{}":undefined,signal:AbortSignal.timeout(30_000)});
 return{status:response.status,body:await response.text(),location:response.headers.get("location")};
}
for(let start=0;start<checks.length;start+=4){
 results.push(...await Promise.all(checks.slice(start,start+4).map(async check=>{
  const started=Date.now();
  try{
   const {status,body,location}=await readResponse(check);
   const sameTarget=value=>{if(!value)return false;try{const target=new URL(value,base);return target.origin===base.origin&&target.pathname+target.search===check.redirectTo;}catch{return false;}};
   // Next's documented streaming redirect is an HTTP 200 with a real refresh
   // meta tag. Require the exact same-origin recovery target, not just a 200.
   const refreshTags=body.match(/<meta\b[^>]*>/gi)??[];
   const streamedRedirect=status===200&&refreshTags.some(tag=>/http-equiv=["']refresh["']/i.test(tag)&&sameTarget(tag.match(/content=["'][^"']*?;\s*url=([^"']+)["']/i)?.[1]));
   const redirectSafe=!check.redirectTo||(status===307&&sameTarget(location))||streamedRedirect;
   const serverError=/Application error: a server-side exception|id="__next_error__"/i.test(body)&&status!==404&&!(check.redirectTo&&streamedRedirect);
   const protectionPage=/Authentication Required|vercel\.com\/sso-api/i.test(body)||check.path.startsWith("/api/")&&/^\s*<!doctype html/i.test(body);
   const sessionSafe=!check.json||body.trim()==="null";
   return {method:check.method??"GET",path:check.path,status,pass:check.status.includes(status)&&redirectSafe&&!serverError&&!protectionPage&&sessionSafe,ms:Date.now()-started};
  }catch(error){return{method:check.method??"GET",path:check.path,pass:false,error:error instanceof Error?error.name:"Request error",ms:Date.now()-started};}
 })));
}
const report={host:base.host,mode:vercelCli?"Vercel-authenticated access; app anonymous":"Public anonymous",checkedAt:new Date().toISOString(),passed:results.filter(result=>result.pass).length,total:results.length,results};
console.log(JSON.stringify(report,null,2));
if(report.passed!==report.total)process.exitCode=1;

