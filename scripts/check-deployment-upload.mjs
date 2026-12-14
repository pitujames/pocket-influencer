// Read-only manifest gate. Never uploads files, reads credentials or prints source contents.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const cli=process.argv[2];if(!cli)throw new Error("Supply the existing installed Vercel CLI entry point.");
const {stdout}=await promisify(execFile)(process.execPath,[cli,"deploy","--dry","--json","--scope","team_QKppX7dumCalhCcjpAKi8bsD"],{cwd:process.cwd(),timeout:60_000,maxBuffer:8*1024*1024});
const manifest=JSON.parse(stdout.slice(stdout.indexOf("{"),stdout.lastIndexOf("}")+1));
if(!Array.isArray(manifest.files))throw new Error("Upload manifest was not returned.");
const files=manifest.files.map(file=>file.path.replaceAll("\\","/"));
const expected=["START-HERE.md","Start-CreatorCrew.cmd","setup.mjs","antigravity-config.mjs","bridge.mjs","write-preflight.mjs","GEMINI.md","skills/creatorcrew/SKILL.md"].map(name=>`assistant-client/${name}`).sort();
const starter=files.filter(path=>path.startsWith("assistant-client/")).sort();
// These three application sources implement /workspace; they are not the
// assistant's private workspace. Keep every other workspace path excluded.
const appWorkspaceSources=new Set(["src/app/workspace/[section]/page.tsx","src/app/workspace/hub.css","src/app/workspace/loading.tsx"]);
const forbidden=files.filter(path=>!appWorkspaceSources.has(path)&&(/(^|\/)(?:\.env[^/]*|\.private|workspace|\.qa-temp|\.codex|\.agents|\.gemini|docs|tests|output|tmp|node_modules|\.vercel)(?:\/|$)/i.test(path)||/(?:^|\/)qa-[^/]+\.(?:png|jpg)$/i.test(path)));
// The existing Companion uses the identical approved application icon. Nothing
// else, including a replacement at either icon path, escapes the media gate.
const approvedIcons=new Set(["public/creatorcrew-app-icon.png","browser-extension/icon.png"]);
const media=files.filter(path=>/\.(?:mp4|mov|mkv|webm|avi|m4v|mp3|wav|m4a|jpg|jpeg|png|webp|gif|heic|pdf|zip)$/i.test(path)&&!(approvedIcons.has(path)&&manifest.files.find(file=>file.path===path)?.sha==="4e89981975d6b482e2070dd47792a534ad75cc79"));
const result={fileCount:files.length,starterSources:starter.length,exactStarter:JSON.stringify(starter)===JSON.stringify(expected),forbiddenFiles:forbidden.length,forbiddenPaths:forbidden,userMediaOrGeneratedDocuments:media.length,unchangedWebsiteIcon:manifest.files.find(file=>file.path==="public/creatorcrew-app-icon.png")?.sha==="4e89981975d6b482e2070dd47792a534ad75cc79",dryRunOnly:true};
console.log(JSON.stringify(result,null,2));
if(!result.exactStarter||forbidden.length||media.length||!result.unchangedWebsiteIcon)process.exitCode=1;
