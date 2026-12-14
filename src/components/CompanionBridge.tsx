"use client";
import type {WorkbenchDraft} from "@/domain/ai-workbench";
import {ProWorkInProgress} from "./ProWorkInProgress";
type Props={draft:WorkbenchDraft|null;busy:boolean;dirty:boolean;prepare:()=>Promise<WorkbenchDraft|null>;onAccept:(destination:"pro"|"review",text:string)=>void;preview?:boolean;assistant?:"gemini"|"meta_ai";returnTo?:string;onBeforeSetup?:()=>void};
export function CompanionBridge(_props:Props){return <ProWorkInProgress/>;}
