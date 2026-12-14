import {fileURLToPath} from "node:url";
import {dirname} from "node:path";
import {prepareWorkspace} from "./setup.mjs";

// Backward-compatible entry point for existing local installs. This helper no
// longer invokes an official model client on another application's behalf.
try{
  if(process.argv.slice(2).some(arg=>arg!=="--prepare-only"))throw new Error("Start the official interactive Antigravity client yourself. This helper only prepares the CreatorCrew workspace; model prompts, headless workers and account rotation are not accepted.");
  const result=await prepareWorkspace(dirname(fileURLToPath(import.meta.url)));
  process.stdout.write(`CreatorCrew workspace prepared: ${result.workspace}\nOpen the official interactive Antigravity CLI in that folder, review its own sign-in and permissions, then check /mcp.\nNo model request, native setting, connection secret or paid fallback was touched. See START-HERE.md.\n`);
}catch(error){process.stderr.write(`${error instanceof Error?error.message:"Workspace setup could not finish."}\n`);process.exitCode=1;}
