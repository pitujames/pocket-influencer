"use client";
import { useState, type KeyboardEvent } from "react";
import { ArrowRight, Check, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { saveFoundationAction } from "@/app/actions/foundation";
import { channelDNAError, channelDNASchema, splitList, type ChannelDNAInput } from "@/domain/channel-dna";
import type { ChannelDNA } from "@/domain/contracts";

type Fields = Omit<ChannelDNAInput, "languages"|"regions"|"tone"|"pillars"|"avoid"|"nonNegotiables"|"directCompetitors"|"formatInspirations"|"resources"> & {
  primaryLanguage:string; secondaryLanguages:string; tone:string; pillars:string; avoid:string; nonNegotiables:string;
  directCompetitors:string; formatInspirations:string; camera:string; teamSize:number;
  editingLevel:ChannelDNAInput["resources"]["editingLevel"];
};

const empty:Fields={channelName:"",contentFormat:"",niche:"",audience:"",primaryLanguage:"",secondaryLanguages:"",baseLocation:"",episodeFlow:"",nonNegotiables:"",tone:"",pillars:"",directCompetitors:"",formatInspirations:"",promise:"",avoid:"",camera:"Phone",teamSize:1,editingLevel:"beginner"};

function toFields(dna?:ChannelDNA|null):Fields{return dna?{
  channelName:dna.channelName,contentFormat:dna.contentFormat??"",niche:dna.niche,audience:dna.audience,
  primaryLanguage:dna.languages[0]??"",secondaryLanguages:dna.languages.slice(1).join(", "),baseLocation:dna.baseLocation??dna.regions[0]??"",
  episodeFlow:dna.episodeFlow??"",nonNegotiables:(dna.nonNegotiables??[]).join(", "),tone:dna.tone.join(", "),pillars:dna.pillars.join(", "),
  directCompetitors:(dna.directCompetitors??[]).join(", "),formatInspirations:(dna.formatInspirations??[]).join(", "),
  promise:dna.promise,avoid:dna.avoid.join(", "),camera:dna.resources.camera,teamSize:dna.resources.teamSize,editingLevel:dna.resources.editingLevel,
}:empty}

function TagInput({value,onChange,label,placeholder,help,error,max=5}:{value:string;onChange:(value:string)=>void;label:string;placeholder:string;help:string;error?:string;max?:number}){
  const[draft,setDraft]=useState("");const items=splitList(value);
  function add(raw=draft){const additions=splitList(raw);if(!additions.length)return;onChange([...new Set([...items,...additions])].slice(0,max).join(", "));setDraft("")}
  function keyDown(event:KeyboardEvent<HTMLInputElement>){if(event.key==="Enter"||event.key===","){event.preventDefault();add()}}
  const id=label.toLowerCase().replace(/\W+/g,"-");
  return <div className="tag-field">
    <div className={`tag-input ${error?"invalid":""}`}>
      {items.map(item=><span className="tag-chip" key={item}>{item}<button type="button" aria-label={`Remove ${item}`} onClick={()=>onChange(items.filter(value=>value!==item).join(", "))}><X size={12}/></button></span>)}
      <input aria-label={label} value={draft} disabled={items.length>=max} onChange={event=>setDraft(event.target.value)} onKeyDown={keyDown} onBlur={()=>add()} placeholder={items.length>=max?"Maximum added":items.length?"Add another":placeholder} aria-invalid={Boolean(error)} aria-describedby={`${id}-help`}/>
    </div>
    <small id={`${id}-help`} className="field-help">{help} · {items.length}/{max} added</small>
    {error&&<small className="field-error" role="alert">{error}</small>}
  </div>
}

export function FoundationForm({initialDNA}:{initialDNA?:ChannelDNA|null}){
  const[fields,setFields]=useState(()=>toFields(initialDNA)),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[pillarError,setPillarError]=useState("");const router=useRouter();
  const set=<K extends keyof Fields>(key:K,value:Fields[K])=>setFields(current=>({...current,[key]:value}));
  function payload(){return{
    channelName:fields.channelName,contentFormat:fields.contentFormat,niche:fields.niche,audience:fields.audience,
    languages:[fields.primaryLanguage.trim(),...splitList(fields.secondaryLanguages)].filter(Boolean),baseLocation:fields.baseLocation,regions:[fields.baseLocation.trim()].filter(Boolean),
    episodeFlow:fields.episodeFlow,nonNegotiables:splitList(fields.nonNegotiables),tone:splitList(fields.tone),pillars:splitList(fields.pillars),
    directCompetitors:splitList(fields.directCompetitors),formatInspirations:splitList(fields.formatInspirations),promise:fields.promise,avoid:splitList(fields.avoid),
    resources:{camera:fields.camera,teamSize:fields.teamSize,editingLevel:fields.editingLevel},
  }}
  async function save(){setMessage("");setPillarError("");const input=payload();const checked=channelDNASchema.safeParse(input);if(!checked.success){const issue=checked.error.issues[0],friendly=channelDNAError(issue.path,issue.message);if(issue.path[0]==="pillars")setPillarError(friendly);else setMessage(friendly);return}setBusy(true);try{const result=await saveFoundationAction(input);if(!result.ok)return setMessage(result.error);setMessage("Channel DNA saved. Now connect your channels for deeper personalisation.");router.push("/accounts");router.refresh()}catch{setMessage("Foundation could not be saved. Your inputs are still here—retry in a moment.")}finally{setBusy(false)}}

  return <>
    <div className={`foundation-state ${initialDNA?"complete":"active"}`}><span><Check size={15}/></span><div><small>{initialDNA?"COMPLETED":"ACTIVE"}</small><strong>{initialDNA?"Channel DNA is ready":"Complete your Channel DNA"}</strong><p>{initialDNA?"Your team is already using this context. Update it whenever your channel direction changes.":"These answers become the creative rules for every idea, script and recommendation."}</p></div></div>
    <div className="grid two foundation-grid">
      <section className="surface"><div className="section-head"><div><span className="step-number">01</span><h2>Identity & audience</h2></div><span className="pill"><Check size={13}/>Required</span></div><div className="grid form-grid">
        <label>Channel name<input className="input" value={fields.channelName} onChange={e=>set("channelName",e.target.value)} placeholder="The Food Show"/></label>
        <label>What kind of show do you make?<input className="input" value={fields.contentFormat} onChange={e=>set("contentFormat",e.target.value)} placeholder="A people-led food game show"/><small>This controls the format. Your topic alone does not define your channel.</small></label>
        <label>What is your niche?<textarea className="input" rows={2} value={fields.niche} onChange={e=>set("niche",e.target.value)} placeholder="Local food, real people and funny challenges"/></label>
        <label>Who should care?<textarea className="input" rows={3} value={fields.audience} onChange={e=>set("audience",e.target.value)} placeholder="Hindi and Marathi viewers who enjoy affordable food and funny challenges"/></label>
        <div className="language-priority"><label>Primary language<input className="input" value={fields.primaryLanguage} onChange={e=>set("primaryLanguage",e.target.value)} placeholder="Hinglish"/><small>Ideas, hooks and scripts will follow this language first.</small></label><label>Secondary languages<input className="input" value={fields.secondaryLanguages} onChange={e=>set("secondaryLanguages",e.target.value)} placeholder="Hindi, Marathi"/><small>Research can use these languages without changing your main voice.</small></label></div>
        <label>Where should Radar start?<input className="input" value={fields.baseLocation} onChange={e=>set("baseLocation",e.target.value)} placeholder="Thane"/><small>Radar starts here and silently widens the search only when stronger opportunities are needed.</small></label>
      </div></section>

      <section className="surface"><div className="section-head"><div><span className="step-number">02</span><h2>Creative rules</h2></div><span className="pill">Every agent</span></div><div className="grid form-grid">
        <label>Your usual episode flow<textarea className="input format-contract" rows={4} value={fields.episodeFlow} onChange={e=>set("episodeFlow",e.target.value)} placeholder="A random person takes me to their favourite place. We order food worth ₹500, play a simple crazy game, the winner eats and the loser pays. Real reactions and playful roasting throughout."/><small>Describe one normal episode. Your team will vary the place and game without changing this core structure.</small></label>
        <label>Every idea must include<input className="input" value={fields.nonNegotiables} onChange={e=>set("nonNegotiables",e.target.value)} placeholder="A real participant, simple game, clear stake, winner and loser, real payoff"/><small>Separate rules with commas. These are mandatory—not optional inspiration.</small></label>
        <label>Viewer promise<textarea className="input" rows={2} value={fields.promise} onChange={e=>set("promise",e.target.value)} placeholder="Every video delivers a funny, affordable local-food payoff"/></label>
        <div className="tag-group"><span>Content pillars — 3 to 5</span><TagInput label="Add a content pillar" value={fields.pillars} error={pillarError} onChange={value=>{set("pillars",value);setPillarError("")}} placeholder="Type a pillar, then press Enter" help="Press Enter or comma after each pillar"/></div>
        <label>Tone<input className="input" value={fields.tone} onChange={e=>set("tone",e.target.value)} placeholder="Funny, raw, surprising"/></label>
        <label>Never suggest<input className="input" value={fields.avoid} onChange={e=>set("avoid",e.target.value)} placeholder="Generic food reviews, fake reactions, dangerous eating, copied trends"/></label>
        <div className="field-row"><label>Camera<input className="input" value={fields.camera} onChange={e=>set("camera",e.target.value)}/></label><label>Team size<input className="input" type="number" min={1} max={50} value={fields.teamSize} onChange={e=>set("teamSize",Number(e.target.value))}/></label></div>
        <label>Editing level<select className="input" value={fields.editingLevel} onChange={e=>set("editingLevel",e.target.value as Fields["editingLevel"])}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
      </div></section>

      <section className="surface competitive-context"><div className="section-head"><div><span className="step-number">03</span><h2>Competitive context</h2></div><span className="pill">Optional · high impact</span></div>
        <p className="context-intro">Teach Radar who competes for your audience—and whose creative craft inspires you. These two lists are always used differently.</p>
        <div className="competitive-grid">
          <div className="context-field"><div className="context-label"><strong>Direct competitors</strong><span>Audience & opportunity gaps</span></div><p>Creators covering a similar niche, audience or local market. Radar studies what they cover and what they miss—never copies them.</p><TagInput label="Add a direct competitor" value={fields.directCompetitors} onChange={value=>set("directCompetitors",value)} placeholder="Name — YouTube @handle" help="Top 5 · YouTube preferred"/></div>
          <div className="context-field inspiration-field"><div className="context-label"><strong>Format inspirations</strong><span>Mechanics & storytelling</span></div><p>Creators whose games, stakes, pacing or payoff you admire. Radar transforms their craft through your DNA—never treats it as trend evidence.</p><TagInput label="Add a format inspiration" value={fields.formatInspirations} onChange={value=>set("formatInspirations",value)} placeholder="Creator or show name" help="Top 5 · names are enough"/></div>
        </div>
      </section>
    </div>
    <div className="foundation-actions"><button className="btn primary" disabled={busy} onClick={()=>void save()}>{busy?<><span className="spinner"/>Saving foundation…</>:<><Save size={15}/>Save & connect accounts<ArrowRight size={15}/></>}</button>{message&&<p className="form-message" role="status">{message}</p>}</div>
  </>
}
