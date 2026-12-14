import type {PlatformPackage} from "@/domain/contracts";
export function publishCaption(item:PlatformPackage){
  const mentions=item.people?.confirmed?item.people.mentions.filter(name=>!new RegExp(`@${name.replace(/\./g,"\\.")}(?![A-Za-z0-9_.])`,"i").test(item.caption)).map(name=>`@${name}`).join(" "):"";
  return [item.caption,mentions,item.hashtags.map(tag=>`#${tag.replace(/^#/,"")}`).join(" ")].filter(Boolean).join("\n\n");
}
export function publishDescription(item:PlatformPackage){return publishCaption({...item,caption:item.description||item.caption}).slice(0,5000);}
