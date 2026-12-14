import {masterPlanSchema} from "./plan-schema";
import {publishingSource} from "./publishing-source";
import {engagementBriefLines} from "./engagement-writing";

export type ApprovedEditorBrief={artifactId:string;revision:number;text:string;truncated:boolean};
type Artifact={id:string;kind:string;revision:number;approved:boolean;payload:unknown};

/** Reuse only the current approved plan; do not generate or silently save notes. */
export function approvedEditorBrief(found:Artifact[]):ApprovedEditorBrief|null{
  const source=publishingSource(found);
  if(!source?.approved||source.kind!=="master_plan")return null;
  const parsed=masterPlanSchema.safeParse(source.payload);
  if(!parsed.success||parsed.data.teamPending)return null;
  const plan=parsed.data;
  const sections=[
    `APPROVED PLAN · revision ${source.revision}\nTitle: ${plan.selectedTitle}\nHook: ${plan.selectedHook}\nPromise: ${plan.promise}`,
    "SCRIPT & VISUALS\n"+plan.script.map((beat,index)=>`${index+1}. ${beat.time}\nSay: ${beat.dialogue}\nShow: ${beat.visual}`).join("\n\n"),
    `EDIT DIRECTION\nPacing: ${plan.edit.pacing}\nSubtitles: ${plan.edit.subtitles}\nMusic direction (confirm rights): ${plan.edit.music}\nSound cues: ${plan.edit.sfx.join("; ")||"None specified"}`,
    ...engagementBriefLines(plan.engagement),
    ...(plan.crew?[
      "EDITOR'S BEAT CHECKLIST\n"+plan.crew.editor.beats.map(beat=>`Beat ${beat.beat+1}: keep ${beat.keep}; cut ${beat.cut}; sound ${beat.sound}; text ${beat.screenText}; attention risk ${beat.attentionRisk}`).join("\n"),
      "FINAL CHECKS\n"+plan.crew.editor.finalChecks.map(value=>`- ${value}`).join("\n"),
    ]:[]),
    "APPROVAL BOUNDARY\nThis is a text handoff from a saved plan, not verification of footage or the finished edit. Protect originals, confirm music rights, and send exports for creator review. No publishing or account access is granted.",
  ];
  const complete=sections.join("\n\n");
  const suffix="\n\n[Shortened to fit this brief. Open the linked project plan for the full approved script and specialist details. This does not approve the edit or grant publishing access.]";
  const truncated=complete.length>8000;
  return {artifactId:source.id,revision:source.revision??0,text:truncated?complete.slice(0,8000-suffix.length).replace(/[\uD800-\uDBFF]$/,"")+suffix:complete,truncated};
}
