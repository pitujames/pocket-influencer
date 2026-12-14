// Checks the real stdio bridge and saved private grant. Never reads the bearer
// into this process, requests generation, changes data or invokes public tools.
import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const child=spawn(process.execPath,[fileURLToPath(new URL("../assistant-client/bridge.mjs",import.meta.url))],{stdio:["pipe","pipe","pipe"],windowsHide:true});
const waiting=new Map();let sequence=0;
const timer=setTimeout(()=>{for(const item of waiting.values())item.reject(new Error("Connector timed out. No fallback was started."));child.kill();},45000);
child.stderr.resume();
const lines=createInterface({input:child.stdout});
lines.on("line",line=>{try{const value=JSON.parse(line),pending=waiting.get(value.id);if(!pending)return;waiting.delete(value.id);value.error?pending.reject(new Error("MCP request rejected.")):pending.resolve(value.result);}catch{}});
child.on("error",()=>{for(const item of waiting.values())item.reject(new Error("Could not start the local bridge."));});
child.on("exit",()=>{for(const item of waiting.values())item.reject(new Error("Bridge closed before confirming the connection."));});
function notify(method,params){child.stdin.write(JSON.stringify({jsonrpc:"2.0",method,params})+"\n");}
function request(method,params){const id=++sequence;return new Promise((resolve,reject)=>{waiting.set(id,{resolve,reject});child.stdin.write(JSON.stringify({jsonrpc:"2.0",id,method,params})+"\n");});}
try{
  const handshake=await request("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"creatorcrew-private-connection-check",version:"1.0"}});
  notify("notifications/initialized",{});
  const listing=await request("tools/list",{});
  const names=listing.tools.map(tool=>tool.name);
  if(!names.includes("creatorcrew_status"))throw new Error("The private connection is not available. Check expiry and permissions; no API fallback was used.");
  const result=await request("tools/call",{name:"creatorcrew_status",arguments:{}});
  if(result.isError)throw new Error("The status check failed. Check expiry and permissions; no API fallback was used.");
  const status=JSON.parse(result.content.find(item=>item.type==="text").text);
  if(status.mode!=="subscription"||status.paidFallback!==false||status.deliveryTools!==false||status.modelCallsByCreatorCrew!==0)throw new Error("Unexpected connector safety status; stop before using a model.");
  let researchContract;
  if(process.argv.includes("--research-contract")){
    let cursor,contractId,source="",pages=0;
    do{
      const response=await request("tools/call",{name:"creatorcrew_contract",arguments:{kind:"research",format:"paged",...(cursor?{cursor}:{})}});
      if(response.isError)throw new Error("Read-only research contract was rejected.");
      const page=JSON.parse(response.content.find(item=>item.type==="text").text);
      if(page.kind!=="research"||page.page!==pages||Buffer.byteLength(JSON.stringify(page),"utf8")>6000||contractId&&page.contractId!==contractId)throw new Error("Research contract paging failed its bounds.");
      contractId??=page.contractId;source+=page.content;pages++;cursor=page.nextCursor;
      if(pages>10)throw new Error("Research contract exceeded its bounded read limit.");
    }while(cursor);
    const contract=JSON.parse(source);
    const digest=`sha256:${createHash("sha256").update(source).digest("hex")}`;
    if(digest!==contractId||!["requestId","dnaUpdatedAt","findings"].every(name=>contract.required?.includes(name)))throw new Error("Research contract digest/fields did not match.");
    researchContract={kind:"research",pages,hashVerified:true,requiredFields:contract.required,writePerformed:false};
  }
  console.log(JSON.stringify({ok:true,checkedAt:new Date().toISOString(),protocolVersion:handshake.protocolVersion,channelName:status.channel.name,mode:status.mode,expiresAt:status.expiresAt,paidFallback:status.paidFallback,deliveryTools:status.deliveryTools,modelCallsByCreatorCrew:status.modelCallsByCreatorCrew,tools:names,...(researchContract?{researchContract}:{})},null,2));
}catch(error){console.error(error instanceof Error?error.message:"Connection check failed.");process.exitCode=1;}
finally{clearTimeout(timer);child.stdin.end();}
