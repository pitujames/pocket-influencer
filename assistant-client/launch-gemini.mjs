import {mkdir,readFile,writeFile,copyFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,join,dirname} from "node:path";
import {spawn} from "node:child_process";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const home=join(root,".qa-temp","gemini-pro-home");
const workspace=join(root,".qa-temp","assistant-workspace");
const cli=join(root,".qa-temp","gemini-pro","node_modules","@google","gemini-cli","bundle","gemini.js");
const safetyPolicy=join(root,"assistant-client","policies","local-safety.toml");
if(!existsSync(cli)){process.stderr.write("Official Gemini CLI is not installed in this CreatorCrew workspace. Follow assistant-client/README.md; do not install a substitute API proxy.\n");process.exit(1);}
// All client settings/auth/cache stay in this workspace. Never override HOME.
// Isolate the model's working directory from source, environment and bearer files.
await mkdir(join(workspace,".gemini","skills","creatorcrew"),{recursive:true});
await mkdir(join(home,".gemini"),{recursive:true});
const settings={general:{disableAutoUpdate:true},telemetry:{enabled:false},billing:{overageStrategy:"never"},advanced:{ignoreLocalEnv:true},model:{maxSessionTurns:16},security:{auth:{selectedType:"oauth-personal"}},mcpServers:{creatorcrew:{command:process.execPath,args:[join(root,"assistant-client","bridge.mjs")],timeout:25000}}};
await writeFile(join(workspace,".gemini","settings.json"),JSON.stringify(settings,null,2));
await copyFile(join(root,"assistant-client","GEMINI.md"),join(workspace,"GEMINI.md"));
await copyFile(join(root,"assistant-client","skills","creatorcrew","SKILL.md"),join(workspace,".gemini","skills","creatorcrew","SKILL.md"));
const childEnv={...process.env,GEMINI_CLI_HOME:home,GEMINI_CLI_NO_RELAUNCH:"true",GEMINI_FORCE_FILE_STORAGE:"true"};
for(const name of ["GEMINI_API_KEY","GOOGLE_API_KEY","GOOGLE_APPLICATION_CREDENTIALS","GOOGLE_GENAI_USE_VERTEXAI","GOOGLE_GENAI_USE_GCA","GOOGLE_CLOUD_PROJECT","GOOGLE_CLOUD_LOCATION","OPENAI_API_KEY","ANTHROPIC_API_KEY"])delete childEnv[name];
const userSettings=join(home,".gemini","settings.json");
// Preserve existing official sign-in state; do not read OAuth credential files.
let saved={};try{saved=JSON.parse(await readFile(userSettings,"utf8"));}catch{}
await writeFile(userSettings,JSON.stringify({...saved,telemetry:{enabled:false},billing:{...saved.billing,overageStrategy:"never"},advanced:{...saved.advanced,ignoreLocalEnv:true},security:{...saved.security,auth:{...saved.security?.auth,selectedType:"oauth-personal"}}},null,2));
if(process.argv.includes("--prepare-only")){process.stdout.write("Gemini workspace prepared. No login, model request or paid fallback was started.\n");process.exit(0);}
process.stderr.write("CreatorCrew personal assistant: official Google sign-in only. No API key is passed. Account/model limits must be checked in Gemini.\n");
const cliArgs=process.argv.slice(2);
// The vendor's administrative subcommands do not accept inference flags.
const controlCommand=["mcp","extensions","skills","hooks","gemma"].includes(cliArgs[0]);
const runArgs=controlCommand?cliArgs:["--policy",safetyPolicy,...cliArgs];
const child=spawn(process.execPath,[cli,...runArgs],{cwd:workspace,env:childEnv,stdio:"inherit",windowsHide:true});
child.on("error",()=>{process.stderr.write("Could not start the official client. No fallback was used.\n");process.exitCode=1;});
child.on("exit",code=>{process.exitCode=code??1;});
