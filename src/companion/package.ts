import {createHash} from "node:crypto";
import {crc32} from "node:zlib";
import {lstat,readFile} from "node:fs/promises";
import {join} from "node:path";
export const COMPANION_PACKAGE_VERSION="1.3.0";
export const COMPANION_FILES=Object.freeze(["manifest.json","website.js","background.mjs","controller.mjs","page-bridge.mjs","panel.html","panel.mjs","panel.css","protocol.mjs","icon.png","README.md","PRIVACY.md"] as const);
const PERMISSIONS=["activeTab","scripting","storage","sidePanel","contextMenus","clipboardWrite"];
function zip(files:Array<{name:string;bytes:Buffer}>){
 const records:Buffer[]=[],directory:Buffer[]=[];let offset=0;
 for(const{name,bytes}of files){const filename=Buffer.from(`CreatorCrew-Companion/${name}`),crc=crc32(bytes),header=Buffer.alloc(30),central=Buffer.alloc(46);
  header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt16LE(33,12);header.writeUInt32LE(crc,14);header.writeUInt32LE(bytes.length,18);header.writeUInt32LE(bytes.length,22);header.writeUInt16LE(filename.length,26);
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(0x800,8);central.writeUInt16LE(33,14);central.writeUInt32LE(crc,16);central.writeUInt32LE(bytes.length,20);central.writeUInt32LE(bytes.length,24);central.writeUInt16LE(filename.length,28);central.writeUInt32LE(offset,42);
  records.push(header,filename,bytes);directory.push(central,filename);offset+=header.length+filename.length+bytes.length;
 }
 const central=Buffer.concat(directory),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...records,central,end]);
}
export async function buildCompanionPackage(repositoryRoot=process.cwd()){
 const root=join(repositoryRoot,"browser-extension"),rootStat=await lstat(root);if(!rootStat.isDirectory()||rootStat.isSymbolicLink())throw new Error("Companion source unavailable.");
 const files:Array<{name:string;bytes:Buffer}>=[];
 for(const name of COMPANION_FILES){const path=join(root,name),stat=await lstat(path);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>(name==="icon.png"?2000000:250000))throw new Error("Companion asset unavailable.");
  const bytes=await readFile(path);if(name!=="icon.png"&&/cc_assistant_[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}|[A-Z]:[\\/]Users[\\/]|AIza[0-9A-Za-z_-]{30,}|\bsk-[A-Za-z0-9_-]{28,}/.test(bytes.toString("utf8")))throw new Error("Companion source safety check failed.");files.push({name,bytes});}
 const manifest=JSON.parse(files.find(file=>file.name==="manifest.json")!.bytes.toString("utf8"));
 if(manifest.manifest_version!==3||manifest.version!==COMPANION_PACKAGE_VERSION||JSON.stringify([...manifest.permissions].sort())!==JSON.stringify([...PERMISSIONS].sort())||manifest.optional_permissions||manifest.host_permissions||manifest.optional_host_permissions||JSON.stringify(manifest.content_scripts)!==JSON.stringify([{matches:["https://creatorcrew-studio.vercel.app/*"],js:["website.js"],run_at:"document_idle",all_frames:false}])||manifest.externally_connectable||manifest.background?.service_worker!=="background.mjs"||manifest.side_panel?.default_path!=="panel.html"||!manifest.content_security_policy?.extension_pages?.includes("connect-src 'none'"))throw new Error("Companion manifest changed. Review its permissions before distributing.");
 const inventory={version:COMPANION_PACKAGE_VERSION,privateCredentialsIncluded:false,modelCalls:false,distribution:"Unpacked Chrome desktop package; installation not verified by download",files:files.map(({name,bytes})=>({name,sha256:createHash("sha256").update(bytes).digest("hex")}))};
 return zip([...files,{name:"package-manifest.json",bytes:Buffer.from(JSON.stringify(inventory,null,2)+"\n")}]);
}
