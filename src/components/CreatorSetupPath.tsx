import Link from "next/link";
import { Check, Fingerprint, Radar, RadioTower } from "lucide-react";

type SetupStep="dna"|"accounts"|"radar";
const steps:Array<{id:SetupStep;label:string;detail:string;href:string;icon:typeof Fingerprint}>=[
  {id:"dna",label:"Channel DNA",detail:"Teach your team",href:"/foundation",icon:Fingerprint},
  {id:"accounts",label:"Connect accounts",detail:"Unlock real signals",href:"/accounts",icon:RadioTower},
  {id:"radar",label:"Trend Radar",detail:"Choose your next move",href:"/ideas",icon:Radar},
];

export function CreatorSetupPath({current,completed=[],inProgress=[]}:{current:SetupStep;completed?:SetupStep[];inProgress?:SetupStep[]}){
  return <nav className="creator-setup-path" aria-label="Creator setup progress">
    {steps.map(step=>{const Icon=step.icon;const done=completed.includes(step.id),started=inProgress.includes(step.id)||step.id===current;return <Link href={step.href} key={step.id} className={`${step.id===current?"active":""} ${done?"complete":""} ${!done&&started?"in-progress":""}`}>
      <span>{done?<Check size={12}/>:<Icon size={12}/>}</span><div><strong>{step.label}</strong><small>{done?"Completed":started?"In progress":"Not started"}</small></div>
    </Link>})}
  </nav>;
}
