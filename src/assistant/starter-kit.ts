import {lstat,readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";

export const STARTER_KIT_VERSION="2026.10.27.2";
export const STARTER_KIT_FILES=Object.freeze([
  "START-HERE.md",
  "Start-CreatorCrew.cmd",
  "setup.mjs",
  "antigravity-config.mjs",
  "bridge.mjs",
  "write-preflight.mjs",
  "GEMINI.md",
  "skills/creatorcrew/SKILL.md",
] as const);

function crc32(bytes:Uint8Array){
  let crc=0xffffffff;
  for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}

/** Minimal uncompressed ZIP, fixed names only; no dependency or executable. */
function zipFiles(files:{name:string;bytes:Buffer}[]){
  const records:Buffer[]=[];const directory:Buffer[]=[];let offset=0;
  for(const {name,bytes} of files){
    const filename=Buffer.from(`CreatorCrew-Pro-Starter/${name}`,"utf8");
    const crc=crc32(bytes);const header=Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);
    header.writeUInt16LE(33,12);
    header.writeUInt32LE(crc,14);header.writeUInt32LE(bytes.length,18);header.writeUInt32LE(bytes.length,22);header.writeUInt16LE(filename.length,26);
    const central=Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(0x800,8);central.writeUInt16LE(33,14);
    central.writeUInt32LE(crc,16);central.writeUInt32LE(bytes.length,20);central.writeUInt32LE(bytes.length,24);central.writeUInt16LE(filename.length,28);central.writeUInt32LE(offset,42);
    records.push(header,filename,bytes);directory.push(central,filename);offset+=header.length+filename.length+bytes.length;
  }
  const centralDirectory=Buffer.concat(directory);const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(centralDirectory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...records,centralDirectory,end]);
}

export async function buildStarterKit(repositoryRoot=process.cwd()){
  const root=join(repositoryRoot,"assistant-client");
  const files:{name:string;bytes:Buffer}[]=[];
  for(const name of STARTER_KIT_FILES){
    // Fixed names only: never enumerate the directory or accept a request path.
    let ancestor=root;
    for(const part of name.split("/").slice(0,-1)){
      const stat=await lstat(ancestor);
      if(!stat.isDirectory()||stat.isSymbolicLink())throw new Error("Starter asset unavailable.");
      ancestor=join(ancestor,part);
    }
    const ancestorStat=await lstat(ancestor);
    if(!ancestorStat.isDirectory()||ancestorStat.isSymbolicLink())throw new Error("Starter asset unavailable.");
    const source=join(root,...name.split("/"));
    const stat=await lstat(source);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.size>200_000)throw new Error("Starter asset unavailable.");
    const bytes=await readFile(source);
    const text=bytes.toString("utf8");
    if(/cc_assistant_[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}|[A-Z]:[\\/]Users[\\/]|tasteanddare@gmail\.com|pitujames007@gmail\.com/i.test(text))throw new Error("Starter safety check failed.");
    files.push({name,bytes});
  }
  const manifest={version:STARTER_KIT_VERSION,containsPrivateConnection:false,requires:["Node.js 24+","Supported official interactive Antigravity CLI"],files:files.map(({name,bytes})=>({name,sha256:createHash("sha256").update(bytes).digest("hex")}))};
  files.push({name:"starter-manifest.json",bytes:Buffer.from(JSON.stringify(manifest,null,2)+"\n")});
  files.push({name:".private/PUT-CONNECTION-HERE.txt",bytes:Buffer.from("Save your separately downloaded connection.json in this folder. Never paste its contents into an AI chat. The starter ZIP has no private connection.\n")});
  return zipFiles(files);
}
