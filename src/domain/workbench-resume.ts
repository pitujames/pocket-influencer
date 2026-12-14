import {workbenchInputSchema,workbenchResultsSchema,type WorkbenchDraft,type WorkbenchInput} from "./ai-workbench";
export const workbenchResumeKey=(channelId:string,task:string,projectId?:string)=>`creatorcrew-task:${channelId}:${task}:${projectId??"new"}`;
/** Temporary browser recovery only; never restores a cost approval or a different saved revision. */
export function recoverWorkbench(value:unknown,channelId:string,task:string,initial:WorkbenchDraft|null,now=Date.now()){
 if(!value||typeof value!=="object")return null;
 const row=value as Record<string,unknown>,creative=row.creative&&typeof row.creative==="object"?row.creative as Record<string,unknown>:null;
 // An unfinished form may have an empty optional idea even though a prepared
 // server brief requires text. Preserve that form without relaxing server input.
 const emptyIdea=creative?.idea==="";
 const input=workbenchInputSchema.safeParse(creative?{...creative,...(emptyIdea?{idea:"Unfinished browser request"}:{})}:null);
 if(!input.success||input.data.channelId!==channelId||input.data.task!==task||typeof row.at!=="number"||now-row.at<0||now-row.at>=86_400_000)return null;
 if(initial?(initial.handoff||row.draftId!==initial.id||row.version!==initial.version||JSON.stringify(input.data)!==JSON.stringify(workbenchInputSchema.parse(initial.input))):row.draftId)return null;
 const result=workbenchResultsSchema.safeParse(row.results);if(!result.success)return null;
 const method:"api"|"compare"|"pro"=row.method==="api"||row.method==="compare"?row.method:"pro";
 const choices=row.choices&&typeof row.choices==="object"?row.choices as Record<string,unknown>:null;const choice=(value:unknown)=>typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=11?value:null;
 return {choices:choices?{pro:choice(choices.pro),api:choice(choices.api)}:null,creative:{...input.data,...(emptyIdea?{idea:""}:{})} as WorkbenchInput,results:result.data,method};
}
