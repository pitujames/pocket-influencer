import {workbenchPrompt,type WorkbenchDraft,type WorkbenchInput,type WorkbenchContext} from "@/domain/ai-workbench";
import type {AIWorkbenchProps} from "@/components/AIWorkbench";
const channelId="00000000-0000-4000-8000-000000000081";
const input:WorkbenchInput={channelId,task:"hooks",idea:"Trying late-night Chinese food in Thane at 1 am. Find out whether the taste is worth staying up for.",facts:"Food and taste result are not confirmed yet. This is a fictional UI example.",duration:30,filming:"solo_phone"};
const context:WorkbenchContext={channel:{id:channelId,name:"Fictional food show",dna:{languages:["Hinglish"],resources:{camera:"Phone"}},dnaUpdatedAt:"2026-11-02T00:00:00Z"},project:null,plan:null,savedComments:[],savedMetrics:[],references:[],teamBriefs:[]};
const pro=`## Hook
Raat ke ek baje—ye Chinese neend todne layak hai?
## Alternatives
1. Ek baje ki bhookh—taste ke liye jaaga rahun?
2. Thane mein ek baje: Chinese worth it hai?
## First shot
Fixed phone at chest height on a stable support, arm's length from the plate. Show yourself lifting the first bite; keep the venue name out until confirmed. Text: “1 AM · Thane”.
Opening steps: Frame the real food and your face. Lift one bite into frame. Say the hook before tasting. No extra filmer needed.
## Story
0–4s: Speak the hook while lifting the bite. Cut on the lift.
4–9s: Show the actual order and what you paid, only after checking the receipt.
9–17s: First bite and real reaction. Hold the reaction long enough to read it.
17–25s: Explain one specific texture or flavour you actually notice.
25–30s: Give your honest verdict on whether it was worth staying up for. Outcome is unfilmed, so decide after tasting.
## Payoff
An earned answer to whether this particular late-night order was worth it; no pre-written rating.
## Confirm
Exact dish, stall identity, actual price and real taste result. This is fictional sample text, not a real generated recommendation.`;
const api=`## Hook
Thane ki raat, Chinese ki baat—chalo taste karte hain.
## First shot
Show the food, then take a bite in a stable phone shot.
## Story
Show the order, first bite, texture and your honest verdict.
## Payoff
Explain what you actually liked, after trying it.
## Confirm
Dish, venue and price are unknown. Fictional example only.`;
export const workbenchFixture:AIWorkbenchProps={channel:{id:channelId,name:"Fictional food show",dna:context.channel.dna},channels:[{id:channelId,name:"Fictional food show"}],projects:[],api:null,nativeMode:true,initial:{id:"00000000-0000-4000-8000-000000000082",input,context,prompt:workbenchPrompt(input,context),results:{pro,api},version:2,savedAt:"2026-11-02T00:00:00Z"} satisfies WorkbenchDraft,saved:[],task:"hooks",preview:true};
