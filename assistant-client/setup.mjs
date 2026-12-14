import {lstat,mkdir,readFile,realpath,writeFile} from "node:fs/promises";
import {dirname,join,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {CREATORCREW_HOST_TOOLS} from "./antigravity-config.mjs";

export function makeWorkspaceConfig(nodeExecutable,bridgeFile){
  if(!nodeExecutable||!bridgeFile)throw new Error("Node and the connector path are required.");
  return {mcpServers:{"creatorcrew-personal":{command:nodeExecutable,args:[bridgeFile],timeoutSeconds:30,enabledTools:[...CREATORCREW_HOST_TOOLS]}}};
}

async function statOrMissing(path){try{return await lstat(path);}catch(error){if(error.code==="ENOENT")return null;throw error;}}
async function checkInside(root,path){
  const pathRelative=relative(root,path);
  if(pathRelative===".."||pathRelative.startsWith(`..${sep}`)||resolve(root,pathRelative)!==path)throw new Error("Setup can only prepare files inside this starter folder.");
  let current=root;
  for(const component of pathRelative.split(sep).filter(Boolean)){
    current=join(current,component);
    const stat=await statOrMissing(current);
    if(stat?.isSymbolicLink())throw new Error("Setup stopped at a linked folder or file. Extract the starter into a normal folder; no existing file was changed.");
  }
}

export async function prepareWorkspace(clientDirectory,{nodeExecutable=process.execPath}={}){
  if(Number(process.versions.node.split(".")[0])<24)throw new Error("Install Node.js 24 LTS from https://nodejs.org/en/download first. Setup has not started an AI request.");
  const root=await realpath(resolve(clientDirectory));
  const workspace=join(root,"workspace");
  const readme=await readFile(join(root,"GEMINI.md"),"utf8");
  const skill=await readFile(join(root,"skills","creatorcrew","SKILL.md"),"utf8");
  const bridge=join(root,"bridge.mjs");
  const bridgeStat=await lstat(bridge);
  if(!bridgeStat.isFile()||bridgeStat.isSymbolicLink())throw new Error("The starter connector is missing or linked. Download a fresh starter kit.");
  const outputs=[
    [join(workspace,"GEMINI.md"),`${readme}\n\n## CreatorCrew workflow\n${skill}`],
    [join(workspace,".agents","skills","creatorcrew","SKILL.md"),skill],
    [join(workspace,".agents","mcp_config.json"),JSON.stringify(makeWorkspaceConfig(nodeExecutable,bridge),null,2)+"\n"],
  ];
  // Preflight every target before writing. Do not overwrite another project's
  // configuration, even if the user accidentally reused a starter directory.
  for(const [path,content] of outputs){
    await checkInside(root,path);
    const stat=await statOrMissing(path);
    if(stat&&(!stat.isFile()||await readFile(path,"utf8")!==content))throw new Error("This workspace already contains different configuration. Keep it unchanged and extract the new starter into a new folder. Your private connection was not moved or replaced.");
  }
  await checkInside(root,join(root,".private"));
  const connection=await statOrMissing(join(root,".private","connection.json"));
  if(connection&&(!connection.isFile()||connection.isSymbolicLink()))throw new Error("Use a normal private connection.json file, not a link. Setup did not read it.");
  await mkdir(join(root,".private"),{recursive:true});
  for(const [path,content] of outputs){
    await mkdir(dirname(path),{recursive:true});
    if(!await statOrMissing(path))await writeFile(path,content,{flag:"wx"});
  }
  return {workspace,connectionPresent:!!connection,configFile:join(workspace,".agents","mcp_config.json")};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    if(process.argv.length>2)throw new Error("This setup takes no arguments. It prepares only this starter folder and never launches an AI client.");
    const result=await prepareWorkspace(dirname(fileURLToPath(import.meta.url)));
    const powershellPath=result.workspace.replace(/'/g,"''");
    process.stdout.write(`\nCreatorCrew workspace ready. No AI request, login or purchase was started.\n\n${result.connectionPresent?"Private connection found (not opened or displayed).":"NEXT: Download your private connection from CreatorCrew into this starter's .private folder as connection.json."}\n\nNEXT: Right-click the workspace folder and choose Open in Terminal.\nOr copy these two lines into PowerShell to open the official interactive client yourself:\n\nSet-Location -LiteralPath '${powershellPath}'\nagy\n\nIf agy is not found, install the official CLI using Google's installation guide in START-HERE.md.\nKeep your own Google account, review mode and extra AI credits OFF.\nRun /mcp and wait for creatorcrew-personal to be healthy.\nThen use the starter prompt in START-HERE.md.\nNative Google settings, Terms and sign-in were not changed.\n`);
  }catch(error){process.stderr.write(`${error instanceof Error?error.message:"Setup could not finish."}\n`);process.exitCode=1;}
}
