import {createCompanionController} from "./controller.mjs";
import {webRequestError,COMPANION_VERSION} from "./protocol.mjs";
const controller=createCompanionController(chrome),openTickets=new Map();
const menuId="creatorcrew-selected-answer";
chrome.runtime.onInstalled.addListener(()=>{
 chrome.contextMenus.removeAll(()=>chrome.contextMenus.create({id:menuId,title:"Bring selected answer to CreatorCrew",contexts:["selection"],documentUrlPatterns:["https://gemini.google.com/*","https://meta.ai/*","https://www.meta.ai/*"]}));
});
chrome.action.onClicked.addListener(tab=>{chrome.sidePanel.open({windowId:tab.windowId}).catch(()=>{});});
chrome.contextMenus.onClicked.addListener((info,tab)=>{
 if(info.menuItemId!==menuId)return;
 chrome.sidePanel.open({windowId:tab.windowId}).catch(()=>{});
 // This menu explicitly requests selected text be brought to the bound website.
 // Preview is still separate from saving, handoff and every public action.
 controller.capture(info.selectionText,tab.url).then(()=>controller.import()).then(state=>chrome.action.setBadgeText({text:state.receipt?.status==="preview_ready"?"✓":"1"})).catch(async error=>{
  await chrome.storage.session.set({creatorcrewCompanionError:String(error?.message??"Answer could not be returned.").slice(0,400)});
 });
});
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
 if(message?.type==="creatorcrew-web"){
  const error=webRequestError(message,sender,chrome.runtime.id);if(error){sendResponse({ok:false,error});return;}
  if(message.command==="presence"){sendResponse({ok:true,value:{version:COMPANION_VERSION,websiteBridge:true,assistants:["gemini","meta_ai"],oneClickLaunch:true}});return;}
  if(message.command==="open"){
   // Chrome requires this open to originate in an actual user gesture.
   const now=Date.now();for(const[key,ticket]of openTickets)if(ticket.expires<now)openTickets.delete(key);
   if(openTickets.size>=100)openTickets.delete(openTickets.keys().next().value);
   chrome.sidePanel.open({windowId:sender.tab.windowId}).then(()=>{const token=crypto.randomUUID();openTickets.set(sender.tab.id,{token,expires:Date.now()+60_000});sendResponse({ok:true,value:{opened:true,launchToken:token}});}).catch(()=>sendResponse({ok:true,value:{opened:false}}));return true;
  }
  if(message.command==="launch"){
   const ticket=openTickets.get(sender.tab.id);openTickets.delete(sender.tab.id);
   if(!ticket||ticket.token!==message.launchToken||ticket.expires<Date.now()){sendResponse({ok:false,error:"Click Open assistant again to approve this launch."});return;}
   controller.launch(message.packet,sender.tab.id).then(value=>sendResponse({ok:true,value})).catch(error=>sendResponse({ok:false,error:String(error?.message??"Use the assistant button in the panel.").slice(0,400)}));return true;
  }
  if(message.command==="complete"){controller.complete(message.packet,sender.tab.id).then(value=>sendResponse({ok:true,value})).catch(error=>sendResponse({ok:false,error:String(error?.message??"Recovery text kept.").slice(0,400)}));return true;}
  controller.connect(message.packet,{id:sender.tab.id,url:sender.url}).then(value=>sendResponse({ok:true,value})).catch(error=>sendResponse({ok:false,error:String(error?.message??"Connection failed.").slice(0,400)}));return true;
 }
 if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("panel.html"))return;
 const commands={read:()=>controller.read(),load:()=>controller.load(),import:()=>controller.import(),status:()=>controller.status(),discard:()=>controller.discard(),clear:()=>controller.clear(),openGemini:()=>controller.openGemini(),openAssistant:()=>controller.openAssistant(),openCreator:()=>controller.openCreator()};
 if(!message||typeof message!=="object"||!Object.hasOwn(commands,message.command)){sendResponse({ok:false,error:"Unknown companion action."});return;}
 Promise.resolve().then(commands[message.command]).then(async value=>{if(["import","discard","clear"].includes(message.command))await chrome.action.setBadgeText({text:""});await chrome.storage.session.remove("creatorcrewCompanionError");sendResponse({ok:true,value});}).catch(error=>sendResponse({ok:false,error:String(error?.message??"Reopen Companion on CreatorCrew.").slice(0,400)}));return true;
});
