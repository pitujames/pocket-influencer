import type {MasterPlan} from "./contracts";
import type {CreatorPlan} from "./creator-plan";
import {scriptBeats} from "./creative-script";
export function callSheet(input:{title:string;approved:boolean;plan:MasterPlan|null;creator:CreatorPlan|null}){
 const p=input.plan,c=input.creator&&!p?input.creator:null;
 const beats=p?p.script.map(row=>({time:row.time,say:row.dialogue,show:row.visual})):scriptBeats(c?.story??"").map(row=>({time:`${row.start}–${row.end}s`,say:row.text,show:""}));
 const hookOptions = p?.hookOptions && p.hookOptions.length ? p.hookOptions : [c?.hook ?? p?.selectedHook ?? "Opening not saved"];
 return {
  title:c?.title??p?.selectedTitle??input.title,
  approved:input.approved,
  hook:c?.hook??p?.selectedHook??"Opening not saved",
  hookOptions,
  language:c?.language??p?.language??"Not specified",
  beats,
  story:beats.length?"":c?.story??"No timed story saved. Open the full plan to finish it.",
  setup:c?.filming??p?.shoot.map(s=>`${s.order}. ${s.shot} · Camera: ${s.camera} · Audio: ${s.audio}`).join("\n")??"Setup not saved",
  shots:p?.shoot??[],
  checks:c?.confirm??"Confirm the actual people, venue, prices, agreed rules and budget before filming. The plan is a proposal; unfilmed results remain undecided.",
  payoff:c?.payoff??p?.promise??"Payoff not saved",
  edit:c?.edit??[p?.edit.pacing,p?.edit.subtitles,p?.edit.music].filter(Boolean).join("\n"),
  editNotes:{
   pacing:p?.edit.pacing??"",
   music:p?.edit.music??"",
   sfx:p?.edit.sfx??[]
  }
 };
}
export type CallSheet=ReturnType<typeof callSheet>;
export function callSheetText(sheet:CallSheet){return [`CREATORCREW / SHOOT SHEET`,sheet.approved?"Saved approved plan":"DRAFT · review before shooting",sheet.title,`Language: ${sheet.language}`,`OPENING\n${sheet.hook}`,`STORY\n${sheet.beats.map(b=>`${b.time} | ${b.say}${b.show?` | Show: ${b.show}`:""}`).join("\n")||sheet.story}`,`SETUP / SHOTS / PROPS\n${sheet.setup}`,`RULES / FACTS / BUDGET TO CONFIRM\n${sheet.checks}`,`PAYOFF\n${sheet.payoff}`,`EDIT NOTES\n${sheet.edit}`].join("\n\n");}
