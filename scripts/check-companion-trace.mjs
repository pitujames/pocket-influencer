import {readFile} from "node:fs/promises";
import {dirname,join,relative,resolve} from "node:path";
import {COMPANION_FILES} from "../src/companion/package.ts";
const root=process.cwd(),file=join(root,".next/server/app/api/companion/download/route.js.nft.json");
const trace=JSON.parse(await readFile(file,"utf8"));
const actual=trace.files.map(name=>relative(root,resolve(dirname(file),name)).replaceAll("\\","/")).filter(name=>name.startsWith("browser-extension/")).map(name=>name.slice("browser-extension/".length)).sort();
if(JSON.stringify(actual)!==JSON.stringify([...COMPANION_FILES].sort())){process.stderr.write(`Companion runtime trace is not its approved ${COMPANION_FILES.length}-file manifest (${actual.length} found). Review before deployment.\n`);process.exitCode=1;}
else process.stdout.write(`Companion runtime trace: exactly ${COMPANION_FILES.length} approved files; no private or development assets.\n`);
