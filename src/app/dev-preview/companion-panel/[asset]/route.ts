import {readFile} from "node:fs/promises";
import {join} from "node:path";
const assets:Record<string,string>={"panel.html":"text/html; charset=utf-8","panel.css":"text/css; charset=utf-8","panel.mjs":"application/javascript; charset=utf-8","protocol.mjs":"application/javascript; charset=utf-8","icon.png":"image/png","PRIVACY.md":"text/plain; charset=utf-8"};
export async function GET(_request:Request,{params}:{params:Promise<{asset:string}>}){
 if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)return new Response("Not found",{status:404});
 const{asset}=await params;if(!Object.hasOwn(assets,asset))return new Response("Not found",{status:404});
 const bytes=await readFile(join(process.cwd(),"browser-extension",asset));return new Response(new Uint8Array(bytes),{headers:{"Content-Type":assets[asset],"Cache-Control":"no-store"}});
}
