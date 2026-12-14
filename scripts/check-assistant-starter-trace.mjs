import {readFile} from "node:fs/promises";
import {dirname,join,relative,resolve} from "node:path";
import {STARTER_KIT_FILES} from "../src/assistant/starter-kit.ts";

const root=process.cwd();
const file=join(root,".next","server","app","api","assistant","starter-kit","route.js.nft.json");
const trace=JSON.parse(await readFile(file,"utf8"));
const actual=trace.files.map(name=>relative(root,resolve(dirname(file),name)).replaceAll("\\","/")).filter(name=>name.startsWith("assistant-client/")).map(name=>name.slice("assistant-client/".length)).sort();
const expected=[...STARTER_KIT_FILES].sort();
if(JSON.stringify(actual)!==JSON.stringify(expected)){
  process.stderr.write(`Starter runtime trace is not the approved ${expected.length}-file manifest (${actual.length} found). Do not deploy until checked.\n`);
  process.exitCode=1;
}else process.stdout.write(`Starter runtime trace: exactly ${expected.length} approved files; private, workspace and legacy/native assets excluded.\n`);
