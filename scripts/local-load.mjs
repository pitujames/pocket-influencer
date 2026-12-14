// Bounded, zero-provider HTTP load check. Starts its own production server with
// an environment allowlist; refuses local env files or a different target.
import {spawn} from "node:child_process";
import {access,mkdir,writeFile} from "node:fs/promises";
import {createServer} from "node:net";
import {setTimeout as delay} from "node:timers/promises";
import path from "node:path";
import {randomBytes} from "node:crypto";
const root=process.cwd();
for(const name of [".env",".env.local",".env.production",".env.production.local"]){
  try{await access(path.join(root,name));}catch{continue;}
  throw new Error("Refusing load test: a local environment file exists. Use an isolated, credential-free workspace.");
}
const port=3102;
await new Promise((resolve,reject)=>{const socket=createServer();socket.once("error",reject);socket.listen(port,"127.0.0.1",()=>socket.close(resolve));});
const temp=path.join(root,".qa-temp");await mkdir(temp,{recursive:true});
const env={NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1",PORT:String(port),HOSTNAME:"127.0.0.1",TEMP:temp,TMP:temp,BETTER_AUTH_SECRET:randomBytes(32).toString("hex"),BETTER_AUTH_URL:`http://127.0.0.1:${port}`};
for(const key of ["PATH","Path","SystemRoot","SYSTEMROOT","WINDIR","ComSpec","PATHEXT"])if(process.env[key])env[key]=process.env[key];
const server=spawn(process.execPath,[path.join(root,"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{cwd:root,env,windowsHide:true,stdio:["ignore","pipe","pipe"]});
let exited=false;server.on("exit",()=>{exited=true;});server.stdout.on("data",()=>{});server.stderr.on("data",()=>{});
const base=`http://127.0.0.1:${port}`;
const paths=[{path:"/login",status:200},{path:"/privacy",status:200},{path:"/api/auth/get-session",status:200,session:true},{path:"/api/automation/health",status:401}];
const results=[];let failed=false;
async function check(index){
  const item=paths[index%paths.length],start=performance.now();
  try{
    const response=await fetch(base+item.path,{redirect:"manual",signal:AbortSignal.timeout(10_000)}),body=await response.text();
    const pass=response.status===item.status&&(!item.session||body.trim()==="null")&&!/id="__next_error__"|Application error: a server-side exception/i.test(body);
    if(!pass)failed=true;
    results.push({path:item.path,status:response.status,pass,ms:Math.round(performance.now()-start)});
  }catch{failed=true;results.push({path:item.path,pass:false,ms:Math.round(performance.now()-start)});}
}
try{
  const deadline=Date.now()+25_000;
  while(true){
    if(exited||Date.now()>deadline)throw new Error("Isolated local server did not start");
    try{await fetch(base+"/login",{signal:AbortSignal.timeout(1000)});break;}catch{await delay(200);}
  }
  // 64 total measured requests, concurrency 4. Abort after an unexpected result.
  const start=performance.now();
  for(let index=0;index<64&&!failed;index+=4)await Promise.all([0,1,2,3].map(offset=>check(index+offset)));
  const elapsedMs=Math.round(performance.now()-start),times=results.map(row=>row.ms).sort((a,b)=>a-b);
  const p95Ms=times[Math.ceil(times.length*.95)-1]??0;
  const report={checkedAt:new Date().toISOString(),scope:"isolated local production server, anonymous reads only",concurrency:4,requests:results.length,passed:results.filter(row=>row.pass).length,p95Ms,elapsedMs,pass:!failed&&results.length===64&&p95Ms<3000,limits:["Not production traffic, provider load, authenticated load or horizontal PostgreSQL contention","No production environment or credentials passed to the server","No model/research/social requests or deliveries"],results};
  await mkdir(path.join(root,"docs/operations-drill"),{recursive:true});await writeFile(path.join(root,"docs/operations-drill/load-report.json"),JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify({requests:report.requests,passed:report.passed,p95Ms,elapsedMs,pass:report.pass,scope:report.scope},null,2));
  if(!report.pass)process.exitCode=1;
}finally{server.kill();}
